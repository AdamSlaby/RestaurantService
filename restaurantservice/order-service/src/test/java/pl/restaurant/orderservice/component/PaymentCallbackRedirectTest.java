package pl.restaurant.orderservice.component;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import pl.restaurant.orderservice.api.controller.PaymentController;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.order.OnlineOrderService;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PaymentCallbackRedirectTest {
    private static final String FRONTEND = "https://shop.example.test/order";

    private PaypalService paypalService;
    private OnlineOrderService orderService;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        paypalService = mock(PaypalService.class);
        orderService = mock(OnlineOrderService.class);
        SitePolicy site = new SitePolicy() {
            @Override
            public String orderServiceUrl() {
                return "https://shop.example.test/api/order";
            }

            @Override
            public String frontendUrl() {
                return FRONTEND;
            }
        };
        mvc = MockMvcBuilders.standaloneSetup(
                new PaymentController(paypalService, mock(PayuService.class), orderService, site)).build();
    }

    @Test
    void cancelRollsBackAndRedirectsToTheFrontend() throws Exception {
        mvc.perform(get("/pay/cancel").param("id", "5"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND))
                .andExpect(content().string(""));
        verify(orderService).rollbackOrder(5L);
    }

    @Test
    void completedCaptureMarksThePaymentAndRedirects() throws Exception {
        when(paypalService.capturePayment(5L)).thenReturn(true);

        mvc.perform(get("/pay/success").param("id", "5"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
        verify(orderService).changePaymentStatus(5L);
        verify(orderService, never()).rollbackOrder(anyLong());
    }

    @Test
    void uncompletedCaptureRollsBackAndRedirects() throws Exception {
        when(paypalService.capturePayment(5L)).thenReturn(false);

        mvc.perform(get("/pay/success").param("id", "5"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
        verify(orderService).rollbackOrder(5L);
    }

    @Test
    void paypalErrorChangesNothingAndRedirects() throws Exception {
        when(paypalService.capturePayment(5L)).thenThrow(new PaypalErrorException("no payment"));

        mvc.perform(get("/pay/success").param("id", "5"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
        verify(orderService, never()).changePaymentStatus(anyLong());
        verify(orderService, never()).rollbackOrder(anyLong());
    }
}
