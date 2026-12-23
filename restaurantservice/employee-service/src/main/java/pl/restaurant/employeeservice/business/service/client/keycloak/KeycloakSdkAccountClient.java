package pl.restaurant.employeeservice.business.service.client.keycloak;

import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Slf4j
@Component
public class KeycloakSdkAccountClient implements KeycloakAccountClient {
    private final Keycloak keycloak;
    private final KeycloakAdminPolicy policy;

    public KeycloakSdkAccountClient(Keycloak keycloak, KeycloakAdminPolicy policy) {
        this.keycloak = keycloak;
        this.policy = policy;
    }

    @Override
    public void createAccount(String id, AccountDetails details, String password) {
        CredentialRepresentation credential = new CredentialRepresentation();
        credential.setTemporary(false);
        credential.setType(CredentialRepresentation.PASSWORD);
        credential.setValue(password);
        UserRepresentation user = representation(details);
        user.setId(id);
        user.setCredentials(Collections.singletonList(credential));
        user.setEnabled(true);
        realm().users().create(user);
    }

    @Override
    public void grantRoleInEveryService(String username, String role) {
        UserResource user = user(username);
        for (String clientId : policy.clients()) {
            ClientRepresentation client = client(clientId);
            RoleRepresentation roleRepresentation = realm().clients().get(client.getId()).roles().get(role).toRepresentation();
            user.roles().clientLevel(client.getId()).add(List.of(roleRepresentation));
        }
    }

    @Override
    public void updateAccount(String username, AccountDetails details) {
        user(username).update(representation(details));
    }

    @Override
    public void deleteAccount(String username) {
        List<UserRepresentation> found = find(username);
        if (found.isEmpty()) {
            log.warn("Keycloak account to delete is already gone");
            return;
        }
        realm().users().get(found.get(0).getId()).remove();
    }

    @Override
    public AccountSummary account(String username) {
        UserResource user = user(username);
        UserRepresentation representation = user.toRepresentation();
        String role = user.roles().clientLevel(client(policy.clientId()).getId()).listAll().get(0).getName();
        return new AccountSummary(representation.getFirstName(), representation.getLastName(), role);
    }

    private RealmResource realm() {
        return keycloak.realm(policy.realm());
    }

    private UserResource user(String username) {
        List<UserRepresentation> found = find(username);
        if (found.isEmpty()) {
            throw new KeycloakAccountNotFoundException();
        }
        return realm().users().get(found.get(0).getId());
    }

    private List<UserRepresentation> find(String username) {
        return realm().users().searchByUsername(username, true);
    }

    private ClientRepresentation client(String clientId) {
        return realm().clients().findByClientId(clientId).get(0);
    }

    private static UserRepresentation representation(AccountDetails details) {
        UserRepresentation user = new UserRepresentation();
        user.setFirstName(details.firstName());
        user.setLastName(details.lastName());
        user.setUsername(details.username());
        return user;
    }
}
