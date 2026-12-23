package pl.restaurant.employeeservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.restaurant.employeeservice.api.response.WorkstationListView;
import pl.restaurant.employeeservice.business.service.WorkstationService;

import java.util.List;

@RestController
@AllArgsConstructor
public class WorkstationController {
    private WorkstationService workstationService;

    @GetMapping("/workstation")
    public List<WorkstationListView> getAllWorkstations() {
        return workstationService.getAllWorkstation();
    }
}
