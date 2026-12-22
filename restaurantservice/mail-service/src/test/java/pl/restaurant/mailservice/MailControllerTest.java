package pl.restaurant.mailservice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.restaurant.mailservice.business.service.MailSender;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.mail.restaurant-address=kontakt@restauracja.example")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MailControllerTest {
    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private MailSender mailSender;

    @Test
    void aContactMessageGoesToTheConfiguredRestaurantAddress() throws Exception {
        mvc.perform(post("/").contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"Anna","email":"anna@example.com","phoneNumber":"500600700","subject":"Pytanie",
                        "content":"Czy macie wolny stolik?"}"""))
                .andExpect(status().isOk());

        verify(mailSender).sendMail(eq("kontakt@restauracja.example"), eq("Pytanie"), contains("Czy macie wolny stolik?"), eq(false));
    }
}
