package pl.restaurant.employeeservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import pl.restaurant.employeeservice.business.exception.AdministratorWorkstationException;
import pl.restaurant.employeeservice.data.repository.EmployeeRepo;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;
import pl.restaurant.security.Role;

@Component
@AllArgsConstructor
public class OnlyAdministratorsAccess implements AdministratorAccess {
    private static final String ADMINISTRATOR = "ADMINISTRATOR";
    private EmployeeRepo employeeRepo;
    private WorkstationRepo workstationRepo;

    @Override
    public void checkWorkstation(Integer workstationId) {
        if (!callerIsAdmin() && workstationRepo.existsByWorkstationIdAndCode(workstationId, ADMINISTRATOR)) {
            throw new AdministratorWorkstationException();
        }
    }

    @Override
    public void checkEmployee(Long employeeId) {
        if (!callerIsAdmin() && employeeRepo.existsByEmployeeIdAndWorkstationCode(employeeId, ADMINISTRATOR)) {
            throw new AccessDeniedException("Account of an administrator");
        }
    }

    private static boolean callerIsAdmin() {
        return Role.ADMIN.isHeldBy(SecurityContextHolder.getContext().getAuthentication());
    }
}
