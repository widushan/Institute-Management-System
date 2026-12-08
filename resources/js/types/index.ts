export type UserRole = 'super_admin' | 'admin' | 'admin_assistant' | 'teacher' | 'student';

export interface InstituteSummary {
    id: number;
    name: string;
    slug?: string;
    category?: string;
    district?: string | null;
    logo_url?: string | null;
    status: 'active' | 'inactive' | 'suspended';
}

export interface AuthUser {
    id: number;
    name: string;
    title?: string | null;
    email: string;
    role: UserRole;
    nic_no?: string | null;
    contact_no?: string | null;
    is_active: boolean;
    institute_id: number | null;
    last_login_at?: string | null;
    institute: InstituteSummary | null;
    permissions?: {
        is_super_admin: boolean;
        can_manage_institute: boolean;
    };
}

export interface InstituteSubmission {
    id: number;
    institute_name: string;
    category: string;
    district: string | null;
    logo_path: string | null;
    logo_url: string | null;
    institute_description: string | null;
    owner_name: string;
    owner_nic: string;
    owner_email: string;
    owner_phone: string;
    estimated_classes: number | null;
    student_count: string | null;
    status: 'pending' | 'registered' | 'rejected';
    review_notes: string | null;
    reviewed_at: string | null;
    registered_institute_id: number | null;
    registered_institute?: { id: number; name: string; status: string } | null;
    created_at: string;
}

export interface Institute {
    id: number;
    name: string;
    slug: string;
    category: string;
    district: string | null;
    logo_path: string | null;
    logo_url: string | null;
    description: string | null;
    owner_name: string;
    owner_nic: string;
    owner_email: string;
    owner_phone: string;
    estimated_classes: number | null;
    student_count_range: string | null;
    status: 'active' | 'inactive' | 'suspended';
    submission_id: number | null;
    admins_count?: number;
    admin_assistants_count?: number;
    subjects_count?: number;
    grades_count?: number;
    teachers_count?: number;
    school_classes_count?: number;
    students_count?: number;
    class_payment_types_count?: number;
    created_at: string;
}

export interface StaffUser {
    id: number;
    name: string;
    email: string;
    nic_no: string | null;
    contact_no: string | null;
    role: 'admin' | 'admin_assistant';
    institute_id: number;
    institute?: InstituteSummary;
    is_active: boolean;
    last_login_at: string | null;
    created_at: string;
    is_current_user?: boolean;
}

export interface Subject {
    id: number;
    institute_id: number;
    name: string;
    code: string | null;
    description: string | null;
    is_active: boolean;
    teachers_count?: number;
    school_classes_count?: number;
    created_at: string;
}

export interface Grade {
    id: number;
    institute_id: number;
    name: string;
    level_order: number;
    description: string | null;
    is_active: boolean;
    teachers_count?: number;
    school_classes_count?: number;
    created_at: string;
}

export interface Teacher {
    id: number;
    institute_id: number;
    user_id: number;
    title: 'Mr' | 'Mrs' | 'Miss';
    full_name: string;
    display_name: string;
    short_name: string;
    nic_no: string;
    contact_no: string;
    email: string;
    grade_id: number | null;
    subject_id: number | null;
    grade?: { id: number; name: string } | null;
    subject?: { id: number; name: string } | null;
    institute?: { id: number; name: string } | null;
    is_active: boolean;
    school_classes_count?: number;
    created_at: string;
}

export interface ClassPaymentType {
    id: number;
    institute_id: number;
    school_class_id: number;
    full_card_amount: string | number;
    half_card_amount: string | number;
    free_card_amount: string | number;
    currency: string;
    school_class?: SchoolClass;
    created_at: string;
}

export interface SchoolClass {
    id: number;
    institute_id: number;
    teacher_id: number;
    grade_id: number;
    subject_id: number;
    name: string;
    is_active: boolean;
    teacher?: { id: number; title: string; full_name: string; display_name?: string; short_name?: string };
    grade?: { id: number; name: string };
    subject?: { id: number; name: string };
    institute?: { id: number; name: string };
    payment_type?: ClassPaymentType | null;
    enrollments_count?: number;
    created_at: string;
}

export type PaymentCardType = 'full_card' | 'half_card' | 'free_card';

export interface StudentEnrollment {
    id: number;
    school_class_id: number;
    payment_type: PaymentCardType;
    status: string;
    enrolled_at: string;
    school_class?: SchoolClass;
}

export interface Student {
    id: number;
    institute_id: number;
    user_id: number;
    student_code: string | null;
    avatar_path?: string | null;
    avatar_url?: string | null;
    full_name: string;
    nic_no: string | null;
    contact_no: string;
    email: string;
    is_active: boolean;
    institute?: {
        id: number;
        name: string;
        category?: string | null;
        district?: string | null;
        logo_url?: string | null;
    };
    enrollments: StudentEnrollment[];
    created_at: string;
}

export interface ApiEnvelope<T> {
    success: boolean;
    message: string;
    data: T;
    meta?: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
}

export type FeePaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'online' | 'free_card';

export interface ClassFeePayment {
    id: number;
    institute_id: number;
    school_class_id: number;
    student_id: number;
    enrollment_id: number | null;
    billing_month: string;
    payment_type: PaymentCardType;
    amount: string | number;
    currency: string;
    payment_method: FeePaymentMethod;
    receipt_no: string | null;
    paid_at: string;
    notes: string | null;
    recorded_by: number | null;
    recorder?: { id: number; name: string; role: UserRole } | null;
    school_class?: { id: number; name: string } | null;
    student?: { id: number; full_name: string; student_code: string | null } | null;
}

export interface ClassFeeRosterRow {
    enrollment_id: number;
    student_id: number;
    student: Student;
    payment_type: PaymentCardType;
    expected_amount: string;
    currency: string;
    is_paid: boolean;
    payment: ClassFeePayment | null;
}

export interface ClassFeeRosterResponse {
    school_class: SchoolClass;
    billing_month: string;
    summary: {
        total_students: number;
        paid_count: number;
        unpaid_count: number;
        total_expected: string;
        total_collected: string;
        total_pending: string;
        currency: string;
    };
    students: ClassFeeRosterRow[];
}

export interface StudentFeeMonthCell {
    month: number;
    billing_month: string;
    is_paid: boolean;
    payment: ClassFeePayment | null;
}

export interface StudentFeeClassSchedule {
    enrollment_id: number;
    school_class: SchoolClass;
    payment_type: PaymentCardType;
    monthly_fee: string;
    currency: string;
    paid_months_in_year: number;
    months: StudentFeeMonthCell[];
}

export interface StudentFeeHistoryResponse {
    student: Student;
    year: number;
    summary: {
        enrolled_classes_count: number;
        total_payments_count: number;
        total_amount_paid: string;
        currency: string;
    };
    class_schedules: StudentFeeClassSchedule[];
    payments: ClassFeePayment[];
}

export interface MonthlyBreakdownRow {
    month: number;
    billing_month: string;
    label: string;
    short_label: string;
    paid_count: number;
    income: string;
    currency: string;
    is_selected: boolean;
    is_current_month: boolean;
    is_past_month: boolean;
}

export interface ClassWiseAnalyticRow {
    class_id: number;
    class_name: string;
    grade_name: string;
    subject_name: string;
    teacher_id?: number;
    teacher_name?: string;
    total_students: number;
    full_card_count: number;
    half_card_count: number;
    free_card_count: number;
    paid_count: number;
    unpaid_count: number;
    collection_rate: number;
    selected_month_expected: string;
    selected_month_income: string;
    selected_month_pending: string;
    previous_month_income: string;
    past_months_income: string;
    all_time_income: string;
    currency: string;
    monthly_breakdown?: MonthlyBreakdownRow[];
}

export interface TeacherWiseAnalyticRow {
    teacher_id: number;
    teacher_name: string;
    subject_name: string;
    class_count: number;
    unique_students: number;
    total_enrollments: number;
    full_card_count: number;
    half_card_count: number;
    free_card_count: number;
    paid_count: number;
    unpaid_count: number;
    selected_month_income: string;
    previous_month_income: string;
    past_months_income: string;
    all_time_income: string;
    currency: string;
}

export interface InstituteAnalyticsReport {
    institute: {
        id: number;
        name: string;
        category?: string;
        district?: string | null;
        logo_url?: string | null;
        status: string;
    };
    billing_month: string;
    previous_month: string;
    year: number;
    currency: string;
    summary: {
        class_count: number;
        teacher_count: number;
        student_count: number;
        total_enrollments: number;
        full_card_count: number;
        half_card_count: number;
        free_card_count: number;
        selected_month_paid_count: number;
        selected_month_unpaid_count: number;
        selected_month_expected: string;
        selected_month_income: string;
        selected_month_pending: string;
        previous_month_income: string;
        past_months_total_income: string;
        all_time_income: string;
        income_change_percent: number;
    };
    class_wise: ClassWiseAnalyticRow[];
    teacher_wise: TeacherWiseAnalyticRow[];
    monthly_breakdown: MonthlyBreakdownRow[];
}

export interface TeacherAnalyticsReport {
    teacher: Teacher;
    institute: {
        id: number;
        name: string;
        logo_url?: string | null;
    } | null;
    billing_month: string;
    previous_month: string;
    year: number;
    currency: string;
    summary: {
        class_count: number;
        student_count: number;
        total_enrollments: number;
        full_card_count: number;
        half_card_count: number;
        free_card_count: number;
        selected_month_paid_count: number;
        selected_month_unpaid_count: number;
        selected_month_expected: string;
        selected_month_income: string;
        selected_month_pending: string;
        previous_month_income: string;
        past_months_total_income: string;
        all_time_income: string;
        income_change_percent: number;
    };
    class_wise: ClassWiseAnalyticRow[];
    monthly_breakdown: MonthlyBreakdownRow[];
}
