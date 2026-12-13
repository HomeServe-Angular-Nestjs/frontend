import { Component, computed, effect, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { IProviderService } from '../../../../../core/models/provider-service.model';
import { ToastNotificationService } from '../../../../../core/services/public/toastr.service';
import { IProfession, IServiceCategory } from '../../../../../core/models/category.model';
import { CategoryService } from '../../../../../core/services/category.service';
import { ServiceManagementService } from '../../../../../core/services/service-management.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../../partials/shared/confirm-dialog-box/confirm-dialog.component';
import { LoadingCircleAnimationComponent } from "../../../partials/shared/loading-Animations/loading-circle/loading-circle.component";
import { SharedDataService } from '../../../../../core/services/public/shared-data.service';
import { ProviderServiceFilterComponent } from './service-filter/service-filter.component';
import { IServiceFilter, StatusToggleType } from '../../../../../core/models/offeredService.model';
import { SortEnum } from '../../../../../core/enums/enums';
import { IPagination } from '../../../../../core/models/booking.model';
import { ProviderPaginationComponent } from "../../../partials/sections/provider/pagination/provider-pagination.component";

@Component({
  selector: 'app-provider-manage-service',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LoadingCircleAnimationComponent,
    ProviderServiceFilterComponent,
    ProviderPaginationComponent
  ],
  templateUrl: './manage-service.component.html',
  styles: [`
    .glass-card {
      background: white;
      border: 1px solid #e5e7eb;
      transition: all 0.3s ease;
    }
    .glass-card:hover {
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
      transform: translateY(-2px);
    }
    .dropdown-container {
      position: relative;
    }
    .dropdown-list {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 0.5rem;
      z-index: 50;
      max-height: 200px;
      overflow-y: auto;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }
    @keyframes fadeInSlideDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .animate-in {
      animation: fadeInSlideDown 0.3s ease-out forwards;
    }
  `]
})
export class ProviderManageServiceComponent implements OnInit, OnDestroy {
  private readonly _fb = inject(FormBuilder);
  private readonly _toastr = inject(ToastNotificationService);
  private readonly _providerServiceManagementService = inject(ServiceManagementService);
  private readonly _categoryService = inject(CategoryService);
  private readonly _dialog = inject(MatDialog);
  private readonly _destroy$ = new Subject<void>();
  private readonly _sharedService = inject(SharedDataService);

  viewMode = signal<'list' | 'form'>('list');
  isEditing = signal(false);
  editingService = signal<IProviderService | null>(null);
  serviceForm!: FormGroup;
  categorySearchControl = new FormControl('');
  imageError = signal<string | null>(null);
  submitted = signal(false);

  services = signal<IProviderService[]>([]);
  loading = signal(false);
  isCreating = signal(false);
  deletingId = signal<string | null>(null);
  skeletonCards = Array.from({ length: 6 }, (_, i) => i);

  professions = signal<IProfession[]>([]);
  serviceCategories = signal<IServiceCategory[]>([]);

  showCategoryDropdown = signal(false);
  selectedFile: File | null = null;
  imagePreview: string | null = null;

  stats = signal({
    total: 0,
    active: 0,
    inactive: 0
  });

  activeFilters = signal<IServiceFilter>({
    sort: SortEnum.LATEST,
    status: 'all',
    isVerified: 'all',
    search: ''
  });

  pagination = signal<IPagination>({
    page: 1,
    limit: 10,
    total: 0
  });

  constructor() {
    effect(() => {
      if (this.viewMode() === 'form') {
        this._loadProfessions();
      }
    });
  }

  ngOnInit(): void {
    this._sharedService.setProviderHeader('Service Management');
    this._loadServices();
    this._initForm();

    this.serviceForm.get('professionId')?.valueChanges
      .pipe(takeUntil(this._destroy$))
      .subscribe(profId => {
        this._loadCategoriesByProf(profId);
      });
  }

  get displayedCategories() {
    const searchText = (this.categorySearchControl.value || '').toLowerCase();
    const cats = this.serviceCategories();
    if (!searchText) return cats;
    return cats.filter(c => c.name.toLowerCase().includes(searchText));
  }

  showError(field: string): boolean {
    const control = this.serviceForm.get(field);
    return !!(control && control.touched && control.invalid);
  }

  selectCategory(cat: IServiceCategory) {
    this.serviceForm.patchValue({
      categoryId: cat.id,
      categoryName: cat.name
    });
    this.showCategoryDropdown.set(false);
    this.categorySearchControl.setValue('');
  }

  onFileSelected(event: any) {
    this.imageError.set(null);
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const maxSize = 2 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      this.imageError.set('Only JPG, JPEG or PNG images are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > maxSize) {
      this.imageError.set('Image size must be 2MB or less.');
      event.target.value = '';
      return;
    }

    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => this.imagePreview = reader.result as string;
    reader.readAsDataURL(file);
  }

  toggleView(mode: 'list' | 'form', service?: IProviderService) {
    if (mode === 'list') {
      this._openListView();
      return;
    }

    if (service) {
      this._openEditForm(service);
      return;
    }

    this._attemptCreateForm();
  }

  deleteService(id: string) {
    this._dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Service',
        message: 'Are you sure you want to delete this service?',
      }
    })
      .afterClosed()
      .subscribe(confirm => {
        if (!confirm) return;
        this.deletingId.set(id);
        this._providerServiceManagementService.deleteService(id)
          .pipe(takeUntil(this._destroy$))
          .subscribe({
            next: () => {
              this.services.update(prev => prev.filter(s => s.id !== id));
              this.deletingId.set(null);
              this._updateStats();
              this._toastr.success('Service deleted successfully');
            },
            error: () => {
              this.deletingId.set(null);
            }
          });
      });
  }

  toggleStatus(service: IProviderService, event: Event) {
    const ele = event.target as HTMLInputElement;
    ele.checked = service.isActive;

    this._providerServiceManagementService.toggleServiceStatus(service.id)
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: () => {
          this.services.update(prev => prev.map(s =>
            s.id === service.id ? { ...s, isActive: !s.isActive } : s
          ));
          this._updateStats();
          this._toastr.info(`Service ${!service.isActive ? 'activated' : 'deactivated'}`);
        },
        error: () => {
          ele.checked = service.isActive;
        }
      });
  }

  isParentInactive(service: IProviderService): boolean {
    return (
      service.category?.isActive === false ||
      service.profession?.isActive === false
    );
  }

  getUnavailabilityReason(service: IProviderService | null): string | null {
    if (!service) return null;
    const professionInactive = service.profession?.isActive === false;
    const categoryInactive = service.category?.isActive === false;

    if (professionInactive && categoryInactive) {
      return 'Category & profession inactive';
    }
    if (professionInactive) {
      return 'Profession inactive';
    }
    if (categoryInactive) {
      return 'Category inactive';
    }
    return null;
  }

  isServiceUnavailable(service: IProviderService): boolean {
    return (
      service.isActive === false ||
      service.category?.isActive === false ||
      service.profession?.isActive === false
    );
  }

  onFiltersChanged(filters: IServiceFilter) {
    this.activeFilters.set(filters);
    this.pagination.update(prev => ({ ...prev, page: 1 }));
    this._loadServices();
  }

  setStatusFilter(status: StatusToggleType) {
    if (this.activeFilters().status === status) return;
    this.activeFilters.update(prev => ({ ...prev, status }));
    this.pagination.update(prev => ({ ...prev, page: 1 }));
    this._loadServices();
  }

  onSubmit() {
    this.imageError.set(null);
    if (this.serviceForm.invalid) {
      this.submitted.set(true);
      this.serviceForm.markAllAsTouched();
      return;
    }

    if (!this.isEditing() && !this.selectedFile && !this.imagePreview) {
      this.imageError.set('Please add a service thumbnail.');
      return;
    }

    const val = this.serviceForm.value;
    const formData = new FormData();
    Object.keys(val).forEach(key => {
      if (!['categoryName', 'id'].includes(key) && val[key] !== null && val[key] !== undefined) {
        formData.append(
          key,
          typeof val[key] === 'object' ? JSON.stringify(val[key]) : val[key]
        );
      }
    });

    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    this.isCreating.set(true);
    const action$ = this.isEditing()
      ? this._providerServiceManagementService.updateService(val.id, formData)
      : this._providerServiceManagementService.createService(formData);


    action$.pipe(
      takeUntil(this._destroy$),
      finalize(() => this.isCreating.set(false))
    ).subscribe({
      next: (res) => {
        const newService = res?.data;
        if (!newService) {
          this._toastr.error(res.message);
          return;
        }

        this.services.update(services => {
          if (this.isEditing()) {
            return services.map(s => s.id === newService.id ? newService : s);
          }
          return [newService, ...services];
        });
        this._toastr.success(this.isEditing() ? 'Service updated' : 'Service created');
        this.viewMode.set('list');
      }
    });
  }

  changePage(newPage: number) {
    this.pagination.update(prev => ({ ...prev, page: newPage }));
    this._loadServices();
  }

  private _loadServices() {
    this.loading.set(true);
    const filters = this.activeFilters();
    const pag = this.pagination();

    this._providerServiceManagementService.getServices({
      search: filters.search,
      status: filters.status,
      sort: filters.sort,
      page: pag.page,
      limit: pag.limit
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntil(this._destroy$))
      .subscribe({
        next: (res) => {
          if (res.data) {
            this.services.set(res.data);
            this.pagination.update(prev => ({ ...prev, total: res.meta?.total ?? (res.data?.length || 0) }));
            this._updateStats();
          }
        },
      });
  }

  private _updateStats() {
    if (this.activeFilters().status !== 'all' || this.activeFilters().search) {
      return;
    }
    const s = this.services();
    const active = s.filter(x => x.isActive).length;
    this.stats.set({
      total: s.length,
      active: active,
      inactive: s.length - active
    });
  }

  private _initForm() {
    this.serviceForm = this._fb.group({
      id: [null],
      professionId: ['', Validators.required],
      categoryId: ['', Validators.required],
      categoryName: ['', Validators.required],
      description: ['', [Validators.required, Validators.minLength(20)]],
      price: [null, [Validators.required, Validators.min(0)]],
      pricingUnit: ['hour', Validators.required],
      estimatedTimeInMinutes: [null, [Validators.required, Validators.min(1)]],
      isActive: [true]
    });
  }

  private _loadProfessions() {
    this._categoryService.getProfessions({ isActive: 'true' })
      .pipe(takeUntil(this._destroy$))
      .subscribe(res => {
        if (res.data) this.professions.set(res.data);
      });
  }

  private _loadCategoriesByProf(profId: string) {
    if (!profId) {
      this.serviceCategories.set([]);
      return;
    }

    this._categoryService.getServiceCategories({ profession: profId, isActive: 'true' }, 1, 100)
      .pipe(takeUntil(this._destroy$))
      .subscribe(res => {
        if (res.data) {
          this.serviceCategories.set(res.data.services);
        }
      });
  }

  private _attemptCreateForm(): void {
    this._providerServiceManagementService.canCreateService()
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: () => {
          this._openCreateForm();
        }
      });
  }

  private _openCreateForm(): void {
    this.viewMode.set('form');
    this.isEditing.set(false);
    this.editingService.set(null);

    this.categorySearchControl.setValue('');
    this.selectedFile = null;
    this.imagePreview = null;
    this.imageError.set(null);
    this.submitted.set(false);

    this.serviceForm.reset({
      pricingUnit: 'hour',
      isActive: true,
      professionId: '',
      categoryId: '',
      categoryName: ''
    });
  }

  private _openEditForm(service: IProviderService): void {
    this.viewMode.set('form');
    this.isEditing.set(true);
    this.isCreating.set(false);
    this.editingService.set(service);

    this.categorySearchControl.setValue('');
    this.selectedFile = null;
    this.imagePreview = service.image || null;
    this.imageError.set(null);
    this.submitted.set(false);

    this.serviceForm.patchValue({
      id: service.id,
      professionId: service.profession.id,
      categoryId: service.category.id,
      categoryName: service.category.name,
      description: service.description,
      price: service.price,
      pricingUnit: service.pricingUnit,
      estimatedTimeInMinutes: service.estimatedTimeInMinutes,
      isActive: service.isActive
    });
  }

  private _openListView(): void {
    this.viewMode.set('list');
    this.isEditing.set(false);
    this.isCreating.set(false);
    this.editingService.set(null);
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }
}
