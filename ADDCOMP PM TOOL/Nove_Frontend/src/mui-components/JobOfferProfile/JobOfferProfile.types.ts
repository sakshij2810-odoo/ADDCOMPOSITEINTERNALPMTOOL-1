export interface IJobOffer {
    teer_category: number;
    noc_category: number;
    wage: number;
    work_permit_status: number;
    job_tenure: number;
    earnings_history: number;
    location: number;
}

export const defaultJobOffer: IJobOffer = {
    teer_category: 0,
    noc_category: 0,
    wage: 0,
    work_permit_status: 0,
    job_tenure: 0,
    earnings_history: 0,
    location: 0,
};
