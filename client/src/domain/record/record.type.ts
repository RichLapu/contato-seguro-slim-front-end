import type { Company } from '@domain/company/company.type';

export namespace Record {
    export type Status =
        | 'awaiting_investigation'
        | 'investigation_in_progress'
        | 'resolved'
        | 'archived';

    export type Model = {
        id: number;
        title: string;
        description: string;
        status: Status;
        company_id: number;
        company?: Company.Model;
        created_at: string;
        updated_at: string | null;
        deleted_at: string | null;
    };
}
