export type HrDepartment =
    | 'Sales'
    | 'Research & Development'
    | 'Human Resources';

export interface HrOverview {
    dataset_type: string;
    source: string;
    summary: {
        total_records: number;
        attrition_count: number;
        non_attrition_count: number;
        attrition_rate: number;
        average_age: number;
        average_monthly_income: number;
        average_years_at_company: number;
    };
    by_department: {
        department: HrDepartment;
        employee_count: number;
        attrition_count: number;
        attrition_rate: number;
        average_monthly_income: number;
    }[];
    by_overtime: {
        overtime: 'Yes' | 'No';
        employee_count: number;
        attrition_count: number;
        attrition_rate: number;
    }[];
    note: string;
}

export interface HrModelMetric {
    model: string;
    precision: number;
    recall: number;
    f1: number;
    roc_auc: number;
    average_precision: number;
    accuracy: number;
    tn: number;
    fp: number;
    fn: number;
    tp: number;
}

export interface HrTestMetric extends HrModelMetric {
    evaluation_set: string;
    threshold: number;
    test_rows: number;
}

export interface HrModelMetrics {
    selected_model: string;
    threshold: number;
    selection_rule: string;
    dataset_type: string;
    validation_comparison: HrModelMetric[];
    selected_model_test: HrTestMetric;
    note: string;
}

export interface HrRiskItem {
    demo_record_id: string;
    department: HrDepartment;
    job_role: string;
    years_at_company: number;
    overtime: 'Yes' | 'No';
    attrition_score: number;
    predicted_attrition: 0 | 1;
}

export interface HrRiskResponse {
    model: string;
    threshold: number;
    dataset_type: string;
    population: string;
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
    flagged_count: number;
    items: HrRiskItem[];
    note: string;
}

export interface HrRiskFilter {
    page?: number;
    page_size?: number;
    department?: HrDepartment;
    predicted_attrition?: 0 | 1;
}

export interface HrmAnalyticsCount {
    label: string;
    count: number;
}

export interface HrmAnalyticsMonth {
    year: number;
    month: number;
    hires: number;
    attendanceEntries: number;
    lateEntries: number;
    approvedLeaveRequests: number;
}

export interface HrmAnalyticsOverview {
    dataSource: 'hrm' | 'hrm-demo';
    scope: 'company' | 'department';

    summary: {
        employeeRecords: number;
        activeEmployees: number;
        departmentsWithEmployees: number;
        pendingLeaveRequests: number;
    };

    departments: HrmAnalyticsCount[];
    statuses: HrmAnalyticsCount[];
    months: HrmAnalyticsMonth[];
}