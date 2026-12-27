package pl.restaurant.employeeservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import pl.restaurant.dictionary.Dictionaries;
import pl.restaurant.employeeservice.api.response.WorkstationListView;
import pl.restaurant.employeeservice.data.repository.WorkstationRepo;

import java.util.List;
import java.util.Map;

@Service
@AllArgsConstructor
public class WorkstationServiceImpl implements WorkstationService {
    private static final String WORKSTATIONS = "workstation";

    private WorkstationRepo workstationRepo;
    private Dictionaries dictionaries;

    @Override
    public List<WorkstationListView> getAllWorkstation() {
        Map<String, String> names = dictionaries.texts(WORKSTATIONS);
        return workstationRepo.findAllByOrderByWorkstationId().stream()
                .map(workstation -> new WorkstationListView(workstation.getWorkstationId(),
                        names.get(workstation.getCode())))
                .toList();
    }
}
