package pl.restaurant.employeeservice.unit;

import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.RoleMappingResource;
import org.keycloak.admin.client.resource.RoleScopeResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import pl.restaurant.employeeservice.business.service.client.keycloak.AccountDetails;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountNotCreatedException;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAccountNotFoundException;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakAdminPolicy;
import pl.restaurant.employeeservice.business.service.client.keycloak.KeycloakSdkAccountClient;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class KeycloakSdkAccountClientTest {
    private final Keycloak keycloak = mock(Keycloak.class);
    private final RealmResource realm = mock(RealmResource.class, RETURNS_DEEP_STUBS);
    private final UsersResource users = mock(UsersResource.class);
    private final UserResource user = mock(UserResource.class);
    private final RoleMappingResource roleMappings = mock(RoleMappingResource.class);
    private final KeycloakSdkAccountClient client = new KeycloakSdkAccountClient(keycloak, new TestPolicy());

    KeycloakSdkAccountClientTest() {
        when(keycloak.realm("restaurant")).thenReturn(realm);
        when(realm.users()).thenReturn(users);
        when(users.searchByUsername("marek-7", true)).thenReturn(List.of(account("user-uuid", "marek-7")));
        when(users.get("user-uuid")).thenReturn(user);
        when(user.roles()).thenReturn(roleMappings);
    }

    @Test
    void createsAnEnabledAccountWithAPermanentPassword() {
        Response created201 = answer(Response.Status.CREATED);
        when(users.create(any())).thenReturn(created201);

        client.createAccount("7", new AccountDetails("marek-7", "Marek", "Kowalski"), "secret");

        verify(created201).close();
        ArgumentCaptor<UserRepresentation> created = ArgumentCaptor.forClass(UserRepresentation.class);
        verify(users).create(created.capture());
        UserRepresentation account = created.getValue();
        assertThat(account.getId()).isEqualTo("7");
        assertThat(account.getUsername()).isEqualTo("marek-7");
        assertThat(account.getFirstName()).isEqualTo("Marek");
        assertThat(account.getLastName()).isEqualTo("Kowalski");
        assertThat(account.isEnabled()).isTrue();
        CredentialRepresentation credential = account.getCredentials().get(0);
        assertThat(credential.getType()).isEqualTo(CredentialRepresentation.PASSWORD);
        assertThat(credential.getValue()).isEqualTo("secret");
        assertThat(credential.isTemporary()).isFalse();
    }

    @Test
    void aRefusedAccountIsReportedAndTheAnswerClosed() {
        Response refusal = answer(Response.Status.CONFLICT);
        when(users.create(any())).thenReturn(refusal);

        assertThatThrownBy(() -> client.createAccount("7", new AccountDetails("marek-7", "Marek", "Kowalski"), "secret"))
                .isInstanceOf(KeycloakAccountNotCreatedException.class).hasMessageContaining("409")
                .hasMessageNotContaining("secret");
        verify(refusal).close();
    }

    @Test
    void grantsTheRoleOfEachConfiguredServiceThroughThatServicesClient() {
        RoleScopeResource newsRoles = givenClient("news-service", "news-uuid");
        RoleScopeResource menuRoles = givenClient("menu-service", "menu-uuid");

        client.grantRoleInEveryService("marek-7", "waiter");

        verify(newsRoles).add(List.of(role("news-uuid", "waiter")));
        verify(menuRoles).add(List.of(role("menu-uuid", "waiter")));
    }

    @Test
    void takesTheRoleOfEachConfiguredServiceAway() {
        RoleScopeResource newsRoles = givenClient("news-service", "news-uuid");
        RoleScopeResource menuRoles = givenClient("menu-service", "menu-uuid");

        client.revokeRoleInEveryService("marek-7", "waiter");

        verify(newsRoles).remove(List.of(role("news-uuid", "waiter")));
        verify(menuRoles).remove(List.of(role("menu-uuid", "waiter")));
    }

    @Test
    void updatesAndDeletesTheAccountFoundByItsUsername() {
        client.updateAccount("marek-7", new AccountDetails("piotr-7", "Piotr", "Kowalski"));
        client.deleteAccount("marek-7");

        ArgumentCaptor<UserRepresentation> updated = ArgumentCaptor.forClass(UserRepresentation.class);
        verify(user).update(updated.capture());
        assertThat(updated.getValue().getUsername()).isEqualTo("piotr-7");
        assertThat(updated.getValue().getFirstName()).isEqualTo("Piotr");
        verify(user).remove();
    }

    @Test
    void findsTheAccountByItsExactUsernameNotByAPartOfIt() {
        UserResource otherUser = mock(UserResource.class);
        when(users.search("marek-7")).thenReturn(List.of(account("other-uuid", "marek-70"), account("user-uuid", "marek-7")));
        when(users.get("other-uuid")).thenReturn(otherUser);

        client.deleteAccount("marek-7");

        verify(user).remove();
        verifyNoInteractions(otherUser);
    }

    @Test
    void aMissingAccountIsReportedInsteadOfTakingAnother() {
        when(users.searchByUsername("ola-1", true)).thenReturn(List.of());
        when(users.search("ola-1")).thenReturn(List.of(account("other-uuid", "ola-12")));

        assertThatThrownBy(() -> client.updateAccount("ola-1", new AccountDetails("ola-1", "Ola", "Nowak")))
                .isInstanceOf(KeycloakAccountNotFoundException.class);
        verify(users, never()).get("other-uuid");
    }

    @Test
    void deletingAnAccountThatIsAlreadyGoneDeletesNothing() {
        when(users.searchByUsername("ola-1", true)).thenReturn(List.of());
        when(users.search("ola-1")).thenReturn(List.of(account("other-uuid", "ola-12")));

        client.deleteAccount("ola-1");

        verify(users, never()).get(org.mockito.ArgumentMatchers.anyString());
    }

    private static Response answer(Response.Status status) {
        Response response = mock(Response.class);
        when(response.getStatusInfo()).thenReturn(status);
        when(response.getStatus()).thenReturn(status.getStatusCode());
        return response;
    }

    private static UserRepresentation account(String id, String username) {
        UserRepresentation account = new UserRepresentation();
        account.setId(id);
        account.setUsername(username);
        return account;
    }

    private RoleScopeResource givenClient(String clientId, String uuid) {
        ClientRepresentation representation = new ClientRepresentation();
        representation.setId(uuid);
        representation.setClientId(clientId);
        when(realm.clients().findByClientId(clientId)).thenReturn(List.of(representation));
        when(realm.clients().get(uuid).roles().get("waiter").toRepresentation()).thenReturn(role(uuid, "waiter"));
        RoleScopeResource clientRoles = mock(RoleScopeResource.class);
        when(roleMappings.clientLevel(uuid)).thenReturn(clientRoles);
        return clientRoles;
    }

    private static RoleRepresentation role(String clientUuid, String name) {
        RoleRepresentation role = new RoleRepresentation();
        role.setId(clientUuid + "-" + name);
        role.setName(name);
        return role;
    }

    private static final class TestPolicy implements KeycloakAdminPolicy {
        public String serverUrl() { return "http://keycloak.test/"; }
        public String realm() { return "restaurant"; }
        public String clientId() { return "employee-service"; }
        public String clientSecret() { return "secret"; }
        public List<String> clients() { return List.of("news-service", "menu-service"); }
    }
}
