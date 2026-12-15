export type MrfStatus =
  | 'Draft'
  | 'Submitted'
  | 'In Review'
  | 'Approved'
  | 'Returned'
  | 'Rejected'
  | 'Closed';

export type HiringTrack = 'With training' | 'No training';

export interface Site {
  id: string;
  code: string;    // BND, CEB, ZAP, LGP
  name: string;
}

export interface Mrf {
  id: string;
  mrf_number: string;
  position_name: string;
  site: Site | null;
  hiring_track: HiringTrack;
  requested_headcount: number;
  passed_final_count: number;
  status: MrfStatus;
  date_needed: string | null;
  request_type: string;
  
}

export interface MrfListResponse {
  data: Mrf[];
}