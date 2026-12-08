import {Injectable} from '@angular/core';
import {ActivatedRouteSnapshot, CanActivate, RouterStateSnapshot, UrlTree} from '@angular/router';
import {Observable} from 'rxjs';
import {EmployeeService} from "../service/employee.service";
import {PageNavigation} from "../service/page-navigation";

@Injectable({
  providedIn: 'root'
})
export class AuthenticationGuard implements CanActivate {
  constructor(private employeeService: EmployeeService, private pageNavigation: PageNavigation) {
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    if (this.employeeService.isLoggedIn()) {
      const role = localStorage.getItem('role');
      if (route.data && !route.data['role'].includes(role)) {
        this.pageNavigation.replace('/login');
        return false;
      } else
        return true;
    } else {
      this.pageNavigation.replace('/login');
      return false;
    }
  }
}
