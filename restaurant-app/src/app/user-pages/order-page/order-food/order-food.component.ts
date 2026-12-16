import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {DishOrderView} from "../../../model/dish/dish-order-view";
import {faMagnifyingGlass, faXmark} from "@fortawesome/free-solid-svg-icons";
import {NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {BasketService} from "../../../service/basket.service";
import { OrderService } from 'src/app/service/order.service';
import { MealService } from 'src/app/service/meal.service';
import { Order } from 'src/app/model/order/order';

@Component({
    selector: 'app-order-food',
    templateUrl: './order-food.component.html',
    styleUrls: ['./order-food.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class OrderFoodComponent implements OnInit {
  showSearchInput: boolean = false;
  searchPhrase: string = '';
  faMagnifyingGlass = faMagnifyingGlass;
  faXmark = faXmark;
  activeId: any = 0;
  searchedDishes: DishOrderView[] = [];
  dishes: DishOrderView[] = [];

  constructor(private modalService: NgbModal, private basketService: BasketService) {
    this.basketService.dishes$.subscribe(dishes => {
      this.dishes = [...dishes];
      this.getDishesByType('Zupy');
    })
  }

  ngOnInit(): void {
  }

  onSearchClick() {
    this.showSearchInput = true;
  }

  onCloseClick() {
    this.showSearchInput = false;
    this.activeId = 0;
    this.getDishesByType('Zupy');
  }

  getDishesByType(type: string) {
    this.searchedDishes = this.dishes.filter(dish => dish.type === type)
  }

  search() {
    if (this.searchPhrase.length > 2) {
      this.searchedDishes = this.dishes
        .filter(dish => dish.name.toLowerCase().includes(this.searchPhrase.toLowerCase()));
    }
  }

  addOrder(dish: DishOrderView) {
    this.basketService.addOrder(dish);
  }
}
