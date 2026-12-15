package pl.restaurant.newsservice.data.entity;

import lombok.*;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class NewsEntity implements Serializable {
    @Serial
    private static final long serialVersionUID = -5052918316498433676L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long newsId;

    @Column(nullable = false)
    private Long employeeId;

    @Column(length = 201, nullable = false)
    private String title;

    @Column(length = 2501, nullable = false)
    private String content;

    @Column(length = 101, nullable = false)
    private String imageUrl;

    @Column(nullable = false)
    private LocalDate publishedDate;
}
