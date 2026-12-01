import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
    HrmAnalyticsOverview,
    HrModelMetrics,
    HrOverview,
    HrRiskFilter,
    HrRiskResponse,
} from './hr-analytics.model';

@Injectable({
    providedIn: 'root',
})
export class HrAnalyticsService {
    private readonly http = inject(HttpClient);

    private readonly hrmApiUrl =
        `${environment.apiBaseUrl}/api/hrm-analytics`;

    private readonly apiUrl =
        'http://127.0.0.1:8000/api/hr-analytics';

    getHrmOverview(months: number = 6): Observable<HrmAnalyticsOverview> {
        const params = new HttpParams()
            .set('months', String(months));

        return this.http.get<HrmAnalyticsOverview>(
            `${this.hrmApiUrl}/overview`,
            { params },
        );
    }

    getOverview(): Observable<HrOverview> {
        return this.http.get<HrOverview>(
            `${this.apiUrl}/overview`,
        );
    }

    getModelMetrics(): Observable<HrModelMetrics> {
        return this.http.get<HrModelMetrics>(
            `${this.apiUrl}/model-metrics`,
        );
    }

    getRisks(
        filter: HrRiskFilter = {},
    ): Observable<HrRiskResponse> {
        let params = new HttpParams()
            .set('page', String(filter.page ?? 1))
            .set('page_size', String(filter.page_size ?? 20));

        if (filter.department !== undefined) {
            params = params.set(
                'department',
                filter.department,
            );
        }

        if (filter.predicted_attrition !== undefined) {
            params = params.set(
                'predicted_attrition',
                String(filter.predicted_attrition),
            );
        }

        return this.http.get<HrRiskResponse>(
            `${this.apiUrl}/risks`,
            { params },
        );
    }
}