package pl.restaurant.orderservice.data.entity;

import lombok.*;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import pl.restaurant.language.Language;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "Online_Order")
public class OnlineOrderEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = 4375707022599619239L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long orderId;

    @Column(nullable = false)
    private Long restaurantId;

    @Column(length = 33, nullable = false)
    private String name;

    @Column(length = 33, nullable = false)
    private String surname;

    @Column(length = 31, nullable = false)
    private String email;

    @Column(length = 16, nullable = false)
    private String phoneNr;

    private Integer floor;

    @Column(nullable = false)
    private Instant orderDate;

    private Instant timeToPaid;

    @Column(nullable = false)
    private boolean isPaid;

    @Column(length = 36)
    private String paypalOrderId;

    @Column(length = 36)
    private String paymentKey;

    @Column(length = 36)
    private String paymentSecret;

    private Instant deliveryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod paymentMethod;

    @Column(precision = 7, scale = 2, nullable = false)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(length = 2, nullable = false)
    @Builder.Default
    private Language language = Language.DEFAULT;

    @OneToMany(mappedBy = "order", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private Set<OnlineOrderMealEntity> meals;

    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinColumn(name = "address_id", nullable = false)
    private AddressEntity address;
}
