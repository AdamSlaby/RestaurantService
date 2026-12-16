import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {chosenRestaurantId} from '../../utility/chosen-restaurant';
import {faSearch, faCheck} from "@fortawesome/free-solid-svg-icons";
import {SupplyInfo} from "../../model/supply/supply-info";
import {Unit} from "../../model/meal/unit";
import {NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {UntypedFormBuilder, Validators} from "@angular/forms";
import {NewSupply} from "../../model/supply/new-supply";
import { SupplyService } from 'src/app/service/supply.service';
import { IngredientService } from 'src/app/service/ingredient.service';
import { UnitService } from 'src/app/service/unit.service';

@Component({
    selector: 'app-supply-page',
    templateUrl: './supply-page.component.html',
    styleUrls: ['./supply-page.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class SupplyPageComponent implements OnInit {
  faSearch = faSearch;
  faCheck = faCheck;
  chosenIngredient!: string;
  supplies!: SupplyInfo[];
  suppliesCopy!: SupplyInfo[];
  loading: boolean = false;
  restaurantChosen = chosenRestaurantId() !== null;
  savedSupplyId: number | null = null;
  saveStatus = '';
  ingredients!: Map<number, String>;
  errors: Map<string, string> = new Map<string, string>();
  units!: Unit[];
  supplyForm = this.fb.group({
    ingredientName: ['', [Validators.required]],
    quantity: [null, [Validators.required, Validators.min(0)]],
    unit: [null, [Validators.required]],
  });

  constructor(private modalService: NgbModal, private fb: UntypedFormBuilder,
              private supplyService: SupplyService, private ingredientService: IngredientService, 
              private unitService: UnitService) { }

  ngOnInit(): void {
    let restaurantId = chosenRestaurantId();
    if (restaurantId === null) {
      return;
    }
    this.supplyService.getAllSupplies(restaurantId).subscribe(data => {
      this.supplies = data;
      this.ingredientService.getAllIngredientsMap().subscribe(data => {
        let map = Object.entries(data);
        this.ingredients = new Map<number, string>();
        map.forEach(value => this.ingredients.set(Number.parseInt(value[0]), value[1]));
        this.supplies.forEach(el => el.ingredientName = this.ingredients.get(el.ingredientId));
        this.suppliesCopy = [...this.supplies];
      }, error => {
        console.error(error);
      });
    }, error => {
      console.error(error);
    });
    
    this.unitService.getAllInvoiceUnits().subscribe(data => {
      this.units = data;
    }, error => {
      console.error(error);
    })
  }

  get f() {
    return this.supplyForm.controls;
  }

  open(content: any) {
    this.supplyForm.reset();
    this.errors.clear();
    this.modalService.open(content, {}).result.then(() => {}).catch(() => {});
  }

  filterIngredientList() {
    this.clearSaveMark();
    const typed = (this.chosenIngredient ?? '').toLowerCase();
    this.suppliesCopy = this.supplies
          .filter(el => el.ingredientName.toLocaleLowerCase().includes(typed));
  }

  clearSaveMark() {
    this.savedSupplyId = null;
    this.saveStatus = '';
  }

  saveSupplyState(index: number) {
    const supply = this.suppliesCopy[index];
    this.clearSaveMark();
    this.errors.clear();
    this.supplyService.updateSupply(supply).subscribe(data => {
      this.savedSupplyId = supply.ingredientId;
      this.saveStatus = 'Zapisano: ' + supply.ingredientName;
    }, error => {
      console.error(error);
      this.errors = new Map(Object.entries(error.error ?? {}).map(([k, v]) => [k + supply.ingredientId, v as string]));
    });
  }

  onIngredientFormSubmit(modal: any) {
    this.errors.clear();
    let supply: NewSupply = {
      restaurantId: chosenRestaurantId(),
      ingredientName: this.supplyForm.get('ingredientName')?.value,
      quantity: this.supplyForm.get('quantity')?.value,
      unitId: this.supplyForm.get('unit')?.value,
    };
    this.loading = true;
    this.supplyService.addSupply(supply).subscribe(data => {
      this.loading = false;
      this.supplies.push({...data, ingredientName: supply.ingredientName});
      this.filterIngredientList();
      modal.close();
    }, error => {
        this.errors = new Map(Object.entries(error.error ?? {}).map(([k, v]) => [k === 'unitId' ? 'unit' : k, v as string]));
        this.supplyForm.markAsPristine();
        this.loading = false;
        console.error(error);
    });
  }

  removeSupply(supply: SupplyInfo, index: number) {
    this.suppliesCopy.splice(index, 1);
    this.supplies.splice(index, 1);
  }
}
