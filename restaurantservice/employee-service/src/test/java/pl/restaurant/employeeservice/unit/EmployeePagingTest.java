package pl.restaurant.employeeservice.unit;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import pl.restaurant.dictionary.Language;
import pl.restaurant.employeeservice.api.request.EmployeeFilters;
import pl.restaurant.employeeservice.api.request.SortDirection;
import pl.restaurant.employeeservice.api.request.SortEvent;
import pl.restaurant.employeeservice.business.service.AdministratorAccess;
import pl.restaurant.employeeservice.business.service.EmployeeServiceImpl;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountClient;
import pl.restaurant.employeeservice.business.service.RestaurantServiceClient;
import pl.restaurant.employeeservice.data.repository.AddressRepo;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.ScheduleRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.RestaurantAccess;
import pl.restaurant.time.BusinessTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmployeePagingTest {
    private final EmployeeRepo employeeRepo = mock(EmployeeRepo.class);
    private final EmployeeServiceImpl service = new EmployeeServiceImpl(employeeRepo, mock(ScheduleRepo.class),
            mock(RestaurantServiceClient.class), mock(AddressRepo.class), mock(WorkstationRepo.class),
            mock(KeycloakAccountClient.class), mock(BusinessTime.class), () -> 4, () -> Language.EN, mock(RestaurantAccess.class),
            mock(AdministratorAccess.class));

    @Test
    void theEmployeeListAsksForPagesOfTheConfiguredSizeAlsoWhenSorted() {
        when(employeeRepo.getEmployees(isNull(), isNull(), isNull(), isNull(), isNull(), eq(Language.EN), any(Pageable.class))).thenReturn(Page.empty());
        EmployeeFilters unsorted = new EmployeeFilters();
        unsorted.setPageNr(1);
        EmployeeFilters sorted = new EmployeeFilters();
        sorted.setSortEvent(SortEvent.builder().column("surname").direction(SortDirection.ASC).build());

        service.getEmployees(unsorted);
        service.getEmployees(sorted);

        ArgumentCaptor<Pageable> pages = ArgumentCaptor.forClass(Pageable.class);
        verify(employeeRepo, times(2)).getEmployees(isNull(), isNull(), isNull(), isNull(), isNull(), eq(Language.EN), pages.capture());
        assertThat(pages.getAllValues()).extracting(Pageable::getPageSize).containsExactly(4, 4);
        assertThat(pages.getAllValues().get(0).getPageNumber()).isEqualTo(1);
    }
}
