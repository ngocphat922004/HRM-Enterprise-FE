import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    DestroyRef,
    OnInit,
    inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';

import {
    HrDepartment,
    HrModelMetrics,
    HrmAnalyticsMonth,
    HrmAnalyticsOverview,
    HrOverview,
    HrRiskResponse,
} from './hr-analytics.model';
import { HrAnalyticsService } from './hr-analytics.service';

type AnalyticsTab = 'overview' | 'ibm' | 'risks' | 'models';
type TrendMetric = 'hires' | 'lateEntries' | 'approvedLeaveRequests';

@Component({
    selector: 'app-hr-analytics',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './hr-analytics.component.html',
    styleUrl: './hr-analytics.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HrAnalyticsComponent implements OnInit {
    private readonly service = inject(HrAnalyticsService);
    private readonly cdr = inject(ChangeDetectorRef);
    private readonly destroyRef = inject(DestroyRef);

    readonly demoEnabled = true;

    readonly trendMetrics: { value: TrendMetric; label: string }[] = [
        { value: 'hires', label: 'Nhân viên vào làm' },
        { value: 'lateEntries', label: 'Lượt đi trễ' },
        {
            value: 'approvedLeaveRequests',
            label: 'Đơn nghỉ phép đã duyệt',
        },
    ];

    hrm: HrmAnalyticsOverview | null = null;
    overview: HrOverview | null = null;
    metrics: HrModelMetrics | null = null;
    risks: HrRiskResponse | null = null;

    months = 6;
    trendMetric: TrendMetric = 'hires';
    activeTab: AnalyticsTab = 'overview';

    isLoading = false;
    isRiskLoading = false;

    errorMessage = '';
    riskErrorMessage = '';

    readonly demoLoading = {
        ibm: false,
        models: false,
    };

    readonly demoErrors = {
        ibm: '',
        models: '',
    };

    selectedDepartment: HrDepartment | '' = '';
    selectedPrediction: '' | '0' | '1' = '';

    page = 1;
    readonly pageSize = 20;

    readonly departments: HrDepartment[] = [
        'Human Resources',
        'Research & Development',
        'Sales',
    ];

    ngOnInit(): void {
        this.loadDashboard();
    }

    loadDashboard(): void {
        if (this.isLoading) {
            return;
        }

        this.isLoading = true;
        this.errorMessage = '';
        this.hrm = null;

        this.service.getHrmOverview(this.months)
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => {
                    this.isLoading = false;
                    this.cdr.markForCheck();
                }),
            )
            .subscribe({
                next: (response) => {
                    this.hrm = response;
                    this.cdr.markForCheck();
                },
                error: (error: unknown) => {
                    this.errorMessage = this.getHrmErrorMessage(error);
                    this.cdr.markForCheck();
                },
            });
    }

    selectTab(tab: AnalyticsTab): void {
        this.activeTab = tab;

        if (tab === 'risks' && this.risks === null) {
            this.loadRisks();
        } else if (tab === 'ibm' || tab === 'models') {
            this.loadDemoTab();
        }
    }

    loadDemoTab(): void {
        if (!this.demoEnabled) {
            return;
        }

        if (
            this.activeTab === 'ibm' &&
            !this.overview &&
            !this.demoLoading.ibm
        ) {
            this.fetchDemo(
                'ibm',
                this.service.getOverview(),
                (response) => {
                    this.overview = response;
                },
            );
        } else if (
            this.activeTab === 'models' &&
            !this.metrics &&
            !this.demoLoading.models
        ) {
            this.fetchDemo(
                'models',
                this.service.getModelMetrics(),
                (response) => {
                    this.metrics = response;
                },
            );
        }
    }

    populationPercent(count: number, total: number): number {
        return total > 0 ? count / total * 100 : 0;
    }

    get trendMaximum(): number {
        const values = (this.hrm?.months ?? [])
            .map((month) => month[this.trendMetric]);

        return Math.max(1, ...values);
    }

    monthLabel(month: HrmAnalyticsMonth): string {
        return `${String(month.month).padStart(2, '0')}/${month.year}`;
    }

    applyRiskFilters(): void {
        if (this.isRiskLoading) {
            return;
        }

        this.page = 1;
        this.loadRisks();
    }

    loadRisks(): void {
        if (this.isRiskLoading) {
            return;
        }

        this.isRiskLoading = true;
        this.riskErrorMessage = '';
        this.risks = null;

        const prediction =
            this.selectedPrediction === ''
                ? undefined
                : this.selectedPrediction === '1'
                    ? 1
                    : 0;

        this.service.getRisks({
            page: this.page,
            page_size: this.pageSize,
            department: this.selectedDepartment || undefined,
            predicted_attrition: prediction,
        })
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => {
                    this.isRiskLoading = false;
                    this.cdr.markForCheck();
                }),
            )
            .subscribe({
                next: (response) => {
                    this.risks = response;
                    this.cdr.markForCheck();
                },
                error: (error: unknown) => {
                    this.riskErrorMessage = this.getErrorMessage(error);
                    this.cdr.markForCheck();
                },
            });
    }

    previousPage(): void {
        if (this.isRiskLoading || this.page <= 1) {
            return;
        }

        this.page -= 1;
        this.loadRisks();
    }

    nextPage(): void {
        if (
            this.isRiskLoading ||
            !this.risks ||
            this.page >= this.risks.total_pages
        ) {
            return;
        }

        this.page += 1;
        this.loadRisks();
    }

    departmentLabel(department: string): string {
        const labels: Record<string, string> = {
            'Human Resources': 'Nhân sự',
            'Research & Development': 'Nghiên cứu và phát triển',
            Sales: 'Kinh doanh',
        };

        return labels[department] ?? department;
    }

    modelLabel(model: string): string {
        const labels: Record<string, string> = {
            logistic_regression: 'Logistic Regression',
            random_forest: 'Random Forest',
            gradient_boosting: 'Gradient Boosting',
        };

        return labels[model] ?? model;
    }

    private fetchDemo<T>(
        tab: 'ibm' | 'models',
        request: Observable<T>,
        setValue: (value: T) => void,
    ): void {
        this.demoLoading[tab] = true;
        this.demoErrors[tab] = '';

        request.pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.demoLoading[tab] = false;
                this.cdr.markForCheck();
            }),
        ).subscribe({
            next: (response) => {
                setValue(response);
                this.cdr.markForCheck();
            },
            error: (error: unknown) => {
                this.demoErrors[tab] = this.getErrorMessage(error);
                this.cdr.markForCheck();
            },
        });
    }

    private getHrmErrorMessage(error: unknown): string {
        if (error instanceof HttpErrorResponse) {
            switch (error.status) {
                case 0:
                    return (
                        'Không kết nối được backend HRM. ' +
                        'Kiểm tra BE đang chạy và cấu hình CORS.'
                    );
                case 401:
                    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
                case 403:
                    return (
                        error.error?.title ??
                        'Tài khoản chưa có quyền xem dữ liệu HR Analytics.'
                    );
                case 404:
                    return (
                        'Không tìm thấy API HR Analytics. ' +
                        'Kiểm tra địa chỉ và phiên bản backend.'
                    );
                case 400:
                    return 'Khoảng thời gian phải từ 1 đến 12 tháng.';
                default:
                    return `API HRM trả lỗi ${error.status}. Vui lòng thử lại.`;
            }
        }

        return 'Không tải được dữ liệu HRM. Vui lòng thử lại.';
    }

    private getErrorMessage(error: unknown): string {
        if (error instanceof HttpErrorResponse) {
            switch (error.status) {
                case 0:
                    return (
                        'Không kết nối được dịch vụ dự báo demo. ' +
                        'Kiểm tra Python đang chạy ở cổng 8000 và cấu hình CORS.'
                    );
                case 404:
                    return 'Không tìm thấy endpoint dự báo demo.';
                case 422:
                    return 'Tham số gửi đến API dự báo demo không hợp lệ.';
                default:
                    return `API dự báo demo trả lỗi ${error.status}.`;
            }
        }

        return 'Không tải được dữ liệu dự báo demo.';
    }
}