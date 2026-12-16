import {Component, Input, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {Dish} from "../../../model/dish/dish";

@Component({
    selector: 'app-dish-list',
    templateUrl: './dish-list.component.html',
    styleUrls: ['./dish-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class DishListComponent implements OnInit {
  @Input() dishes!: Dish[];
  @Input() showBest!: boolean;
  constructor() { }

  ngOnInit(): void {
  }

}
