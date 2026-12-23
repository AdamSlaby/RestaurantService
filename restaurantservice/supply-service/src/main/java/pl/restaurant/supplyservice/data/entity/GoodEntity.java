package pl.restaurant.supplyservice.data.entity;

import lombok.*;
import pl.restaurant.supplyservice.api.request.TaxType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.io.Serial;
import java.io.Serializable;
import java.math.BigDecimal;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "Good")
public class GoodEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = -2486890964036472326L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long goodId;

    @Column(nullable = false)
    private Integer ingredientId;

    @Column(precision = 7, scale = 2, nullable = false)
    private BigDecimal quantity;

    @Column(precision = 5, scale = 2, nullable = false)
    private BigDecimal unitNetPrice;

    @Column(precision = 6, scale = 2, nullable = false)
    private BigDecimal discount;

    @Column(precision = 7, scale = 2, nullable = false)
    private BigDecimal netPrice;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TaxType taxType;

    @Column(precision = 6, scale = 2, nullable = false)
    private BigDecimal taxPrice;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "unit_id", nullable = false)
    private UnitEntity unit;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "invoice_id", nullable = false)
    private InvoiceEntity invoice;
}
