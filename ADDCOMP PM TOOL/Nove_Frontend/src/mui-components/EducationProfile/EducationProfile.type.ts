export interface IEducationProfile {
    from: string;
    to: string;
    qualification: string | null;
    marks_percentage: string | null;
    school_or_university: string | null;
    city: string | null;
    country: string | null;
    program_details: string | null;
    is_eca_approved?: 0 | 1;
}

export const defaultEducationProfile: IEducationProfile = {
    from: '',
    to: '',
    qualification: '',
    marks_percentage: null,
    school_or_university: '',
    city: '',
    country: '',
    program_details: '',
};
