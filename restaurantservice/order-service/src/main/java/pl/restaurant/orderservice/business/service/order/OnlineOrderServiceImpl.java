package pl.restaurant.orderservice.business.service.order;

import lombok.AllArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.ApplicationContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import pl.restaurant.language.RequestLanguage;
import pl.restaurant.orderservice.api.mapper.AddressMapper;
import pl.restaurant.orderservice.api.mapper.OnlineOrderMapper;
import pl.restaurant.orderservice.api.request.GenerateChartOptions;
import pl.restaurant.orderservice.api.request.OnlineOrder;
import pl.restaurant.orderservice.api.request.Order;
import pl.restaurant.orderservice.api.request.OrderFilters;
import pl.restaurant.orderservice.api.response.ActiveOrder;
import pl.restaurant.orderservice.api.response.DeliveryTerms;
import pl.restaurant.orderservice.api.response.OnlineOrderInfo;
import pl.restaurant.orderservice.api.response.OrderShortInfo;
import pl.restaurant.orderservice.api.response.ReservedOrder;
import pl.restaurant.orderservice.api.response.RestaurantShortInfo;
import pl.restaurant.orderservice.api.response.chart.ChartData;
import pl.restaurant.orderservice.business.exception.CannotCompleteOrderException;
import pl.restaurant.orderservice.business.exception.InvalidOrderException;
import pl.restaurant.orderservice.business.exception.OrderBelowMinimumException;
import pl.restaurant.orderservice.business.exception.OrderNotFoundException;
import pl.restaurant.orderservice.business.exception.RestaurantNotFoundException;
import pl.restaurant.orderservice.business.model.MealAmount;
import pl.restaurant.orderservice.business.service.MessagingPolicy;
import pl.restaurant.orderservice.business.service.payment.PaymentKeys;
import pl.restaurant.orderservice.business.service.payment.PaymentTermsPolicy;
import pl.restaurant.orderservice.business.service.client.keycloak.KeycloakClient;
import pl.restaurant.orderservice.business.service.client.MenuServiceClient;
import pl.restaurant.orderservice.business.service.client.RestaurantServiceClient;
import pl.restaurant.orderservice.business.service.statistic.Time;
import pl.restaurant.orderservice.data.entity.AddressEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderEntity;
import pl.restaurant.orderservice.data.entity.OnlineOrderMealEntity;
import pl.restaurant.orderservice.data.entity.PaymentMethod;
import pl.restaurant.orderservice.data.repository.AddressRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderMealRepo;
import pl.restaurant.orderservice.data.repository.OnlineOrderRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class OnlineOrderServiceImpl implements OnlineOrderService {
    private static final String BEARER_TOKEN = "Bearer ";
    private OnlineOrderRepo orderRepo;
    private AddressRepo addressRepo;
    private OnlineOrderMealRepo mealRepo;
    private MenuServiceClient menuClient;
    private RestaurantServiceClient restaurantClient;
    private RabbitTemplate rabbitTemplate;
    private ApplicationContext applicationContext;
    private KeycloakClient keycloakClient;
    private MessagingPolicy messagingPolicy;
    private PaymentTermsPolicy paymentTerms;
    private BusinessTime businessTime;
    private RestaurantAccess restaurantAccess;
    private RequestLanguage requestLanguage;

    @Override
    public OnlineOrderEntity getOrder(Long orderId) {
        return orderRepo.getByOrderId(orderId)
                .orElseThrow(OrderNotFoundException::new);
    }

    @Override
    public OnlineOrderEntity getOrderToPay(Long orderId, String secret) {
        return orderRepo.getByOrderId(orderId)
                .filter(order -> PaymentKeys.matches(order.getPaymentSecret(), secret))
                .orElseThrow(OrderNotFoundException::new);
    }

    @Override
    public OnlineOrderInfo getOrderInfo(Long orderId) {
        OnlineOrderEntity order = orderRepo.getByOrderId(orderId)
                .orElseThrow(OrderNotFoundException::new);
        restaurantAccess.check(order.getRestaurantId());
        RestaurantShortInfo restaurant = restaurantClient.getRestaurantShortInfo(order.getRestaurantId());
        return OnlineOrderMapper.mapDataToInfo(order, restaurant);
    }

    @Override
    public Page<OrderShortInfo> getOrderList(OrderFilters filters, Pageable pageable) {
        LocalDate day = filters.getOrderDate();
        Instant from = null;
        Instant to = null;
        if (day != null) {
            from = businessTime.startOf(day);
            to = businessTime.startOf(day.plusDays(1));
        }
        if (filters.getIsCompleted() != null && filters.getIsCompleted())
            return orderRepo.getDeliveredOrders(filters.getRestaurantId(), filters.getOrderId(), from, to,
                    filters.getIsCompleted(), pageable);
        else
            return orderRepo.getNotDeliveredOrders(filters.getRestaurantId(), filters.getOrderId(), from, to,
                    filters.getIsCompleted(), pageable);
    }

    @Override
    public List<ActiveOrder> getActiveOrders(Long restaurantId) {
        return orderRepo.getActiveOrders(restaurantId).stream()
                .map(OnlineOrderMapper::mapDataToActive)
                .collect(Collectors.toList());
    }

    @Override
    public String getOrderDescription(OnlineOrderEntity order) {
        StringBuilder builder = new StringBuilder();
        builder.append("Imie i nazwisko: ").append(order.getName()).append(" ").append(order.getSurname()).append("\n");
        builder.append("Email: ").append(order.getEmail()).append("\n");
        builder.append("Metoda płatności: ").append(order.getPaymentMethod().toString()).append("\n");
        builder.append("Cena do zapłaty: ").append(order.getPrice().toString()).append("\n");
        return builder.toString();
    }

    @Override
    public ReservedOrder reserveOrder(OnlineOrder onlineOrder) {
        if (!restaurantClient.isRestaurantExist(onlineOrder.getRestaurantId()))
            throw new RestaurantNotFoundException();
        BigDecimal price = priceWithDelivery(onlineOrder);
        String token = keycloakClient.accessToken();
        String error = menuClient.validateOrders(onlineOrder.getRestaurantId(), onlineOrder.getOrders(),
                BEARER_TOKEN + token);
        if (error != null)
            throw new InvalidOrderException(error);
        return getOnlineOrderServiceProxy().saveOrder(onlineOrder, price);
    }

    private BigDecimal priceWithDelivery(OnlineOrder onlineOrder) {
        DeliveryTerms terms = restaurantClient.getDeliveryTerms(onlineOrder.getRestaurantId());
        BigDecimal price = onlineOrder.getOrders().stream()
                .map(Order::getPrice)
                .reduce(terms.deliveryFee(), BigDecimal::add);
        if (price.compareTo(terms.minimalDeliveryPrice()) < 0) {
            throw new OrderBelowMinimumException();
        }
        return price;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public ReservedOrder saveOrder(OnlineOrder onlineOrder, BigDecimal price) {
        try {
            AddressEntity address = addressRepo.save(AddressMapper.mapObjectToData(onlineOrder.getAddress()));
            OnlineOrderEntity newOrder = OnlineOrderMapper.mapObjectToData(onlineOrder, price, address,
                    businessTime.now(), paymentTerms.paymentDeadline(), requestLanguage.current());
            newOrder.setPaymentSecret(PaymentKeys.generate());
            OnlineOrderEntity onlineOrderEntity = orderRepo.save(newOrder);
            Set<OnlineOrderMealEntity> meals = new HashSet<>();
            for (Order order : onlineOrder.getOrders())
                meals.add(mealRepo.save(OnlineOrderMapper.mapOrderToData(order, onlineOrderEntity)));
            if (onlineOrder.getPaymentMethod() != PaymentMethod.PAYPAL &&
                    onlineOrder.getPaymentMethod() != PaymentMethod.PAYU) {
                RestaurantShortInfo restaurant = restaurantClient.getRestaurantShortInfo(onlineOrder.getRestaurantId());
                rabbitTemplate.convertAndSend(messagingPolicy.orderQueue(),
                        OnlineOrderMapper.mapDataToEmailInfo(onlineOrderEntity, meals, restaurant));
            }
            return new ReservedOrder(onlineOrderEntity.getOrderId(), onlineOrderEntity.getPaymentSecret());
        } catch (Exception ex) {
            String token = keycloakClient.accessToken();
            menuClient.rollbackOrderSupplies(onlineOrder.getRestaurantId(), onlineOrder.getOrders(),
                    BEARER_TOKEN + token);
            throw ex;
        }
    }

    public void rollbackOrder(Long orderId) {
        OnlineOrderEntity order = orderRepo.getByOrderId(orderId).orElseThrow(OrderNotFoundException::new);
        getOnlineOrderServiceProxy().rollbackOrder(order);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void rollbackOrder(OnlineOrderEntity order) {
        List<Order> orders = order.getMeals().stream()
                .map(OnlineOrderMapper::mapDataToOrder)
                .collect(Collectors.toList());
        String token = keycloakClient.accessToken();
        menuClient.rollbackOrderSupplies(order.getRestaurantId(), orders,
                BEARER_TOKEN + token);
        deleteOrder(order);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void deleteOrder(OnlineOrderEntity order) {
        orderRepo.deleteById(order.getOrderId());
        mealRepo.deleteMealsByOrderId(order.getOrderId());
    }

    @Override
    public void changePaymentStatus(Long orderId) {
        OnlineOrderEntity order = orderRepo.getByOrderId(orderId).orElseThrow(OrderNotFoundException::new);
        order.setPaid(true);
        orderRepo.save(order);
        RestaurantShortInfo restaurant = restaurantClient.getRestaurantShortInfo(order.getRestaurantId());
        rabbitTemplate.convertAndSend(messagingPolicy.orderQueue(), OnlineOrderMapper.mapDataToEmailInfo(order, restaurant));
    }

    @Override
    @Transactional
    public void savePaypalPayment(Long orderId, String paypalOrderId, String paymentKey) {
        OnlineOrderEntity order = orderRepo.getByOrderId(orderId).orElseThrow(OrderNotFoundException::new);
        order.setPaypalOrderId(paypalOrderId);
        order.setPaymentKey(paymentKey);
        orderRepo.save(order);
    }

    @Override
    public void completeOrder(Long orderId) {
        OnlineOrderEntity order = orderRepo.findById(orderId).orElseThrow(OrderNotFoundException::new);
        restaurantAccess.check(order.getRestaurantId());
        if (!order.isPaid() && (order.getPaymentMethod() == PaymentMethod.PAYPAL ||
                order.getPaymentMethod() == PaymentMethod.PAYU))
            throw new CannotCompleteOrderException();
        else
            order.setPaid(true);
        order.setDeliveryDate(businessTime.now());
        orderRepo.save(order);
    }

    @Override
    public BigDecimal getTodayIncome(Long restaurantId, Instant from, Instant to) {
        BigDecimal income = orderRepo.getTodayIncome(restaurantId, from, to);
        return income == null ? BigDecimal.ZERO : income;
    }

    @Override
    public Integer getTodayDeliveredOrders(Long restaurantId, Instant from, Instant to) {
        Integer amount = orderRepo.getTodayDeliveredOrders(restaurantId, from, to);
        return amount == null ? 0 : amount;
    }

    @Override
    public Integer getTodayDeliveredMealsAmount(Long restaurantId, Instant from, Instant to) {
        Integer amount = mealRepo.getTodayDeliveredMealsAmount(restaurantId, from, to);
        return amount == null ? 0 : amount;
    }

    @Override
    public Integer getActiveOrdersAmount(Long restaurantId, Instant from, Instant to) {
        Integer amount = orderRepo.getActiveOrdersAmount(restaurantId, from, to);
        return amount == null ? 0 : amount;
    }

    @Override
    public List<Instant> getOrderAmountFromHours(Long restaurantId, Instant from, Instant to) {
        return orderRepo.getOrderAmountFromHours(restaurantId, from, to);
    }

    @Override
    public Long getCompareOrderChart(Time time, GenerateChartOptions data) {
        return orderRepo.getCompareOrderChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public BigDecimal getCompareOrderIncomeChart(Time time, GenerateChartOptions data) {
        BigDecimal income = orderRepo.getCompareOrderIncomeChart(data.getPlaceId(), time.getFrom(), time.getTo());
        return income == null ? BigDecimal.ZERO : income;
    }

    @Override
    public List<ChartData> getPaymentMethodAmountChart(Time time, GenerateChartOptions data) {
        return orderRepo.getPaymentMethodAmountChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public List<ChartData> getDishAmountChart(Time time, GenerateChartOptions data) {
        return mealRepo.getDishAmountChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public List<ChartData> getDishIncomeChart(Time time, GenerateChartOptions data) {
        return mealRepo.getDishIncomeChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public List<ChartData> getOrdersAmountWithDishesAmountChart(Time time, GenerateChartOptions data) {
        return orderRepo.getOrdersAmountWithDishesAmountChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public List<ChartData> getAvgCompletionTimeWithDishesAmountChart(Time time, GenerateChartOptions data) {
        return orderRepo.getAvgCompletionTimeWithDishesAmountChart(data.getPlaceId(), time.getFrom(), time.getTo());
    }

    @Override
    public Map<Integer, MealAmount> getMostPopularMeals(Time time) {
        return mealRepo.getMealsAmount(time.getFrom(), time.getTo()).stream()
                .collect(Collectors.toMap(MealAmount::getMealId, v -> v));
    }

    @Scheduled(fixedDelayString = "${app.payment.terms.unpaid-check-interval}")
    public void checkIfOrderWasPaid() {
        Instant from = businessTime.now().minus(paymentTerms.unpaidCheckWindow());
        Instant to = businessTime.startOf(businessTime.today().plusDays(1));
        List<OnlineOrderEntity> orders = orderRepo.getOrdersByDate(from, to);
        for (OnlineOrderEntity order : orders) {
            if (isOrderUnpaid(order))
                getOnlineOrderServiceProxy().rollbackOrder(order);
        }
    }

    private OnlineOrderServiceImpl getOnlineOrderServiceProxy() {
        return applicationContext.getBean(this.getClass());
    }

    private boolean isOrderUnpaid(OnlineOrderEntity order) {
        Instant now = businessTime.now();
        if (order.getTimeToPaid() != null)
            return (!now.isBefore(order.getTimeToPaid()) && !order.isPaid());
        else
            return false;
    }
}
