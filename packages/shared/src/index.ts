// Normalized types for database storage

export interface Creator {
  nameHebrew: string;
  nameEnglish: string;
  id?: string;
  role: 'author' | 'composer' | 'arranger' | 'performer';
}

export interface Work {
  id: string;
  source: 'acum' | 'ifpi';
  titleHebrew: string;
  titleEnglish?: string;
  alternativeTitle?: string;
  registrationDate?: string;
  publicationDate?: string;
  duration?: string;
  creators: Creator[];
  performers: Creator[];
  albums?: string[];
  versionCount?: number;
  albumCount?: number;
  pool?: string;
  rawData: unknown;
}

export interface SearchResult {
  source: 'acum' | 'ifpi';
  query: string;
  totalResults: number;
  works: Work[];
  fetchedAt: Date;
}

// Creator info returned from ACUM
export interface CreatorInfo {
  id: string;
  nameHebrew: string;
  nameEnglish: string;
  workCount: number;
  versionCount: number;
  participationCount: number;
  profession?: string;
  memberType?: string;
  joinYear?: string;
  rawData: unknown;
}

export interface CreatorSearchResult {
  source: 'acum';
  query: string;
  creators: CreatorInfo[];
  fetchedAt: Date;
}

export interface CreatorWorksResult extends SearchResult {
  creator: CreatorInfo;
}

// Dashboard types - for the artist's personal view
export interface ArtistProfile {
  id: string;
  acumId?: string;
  ifpiArtistName?: string;
  nameHebrew: string;
  nameEnglish?: string;
  stageNameHebrew?: string;
  stageNameEnglish?: string;
  joinYear?: string;
  profession?: string;
}

export interface DashboardStats {
  totalWorks: number;
  totalRecordings: number;
  worksByRole: {
    author: number;
    composer: number;
    arranger: number;
  };
  worksByPool: Record<string, number>;
  worksByYear: Record<string, number>;
  recentWorks: Work[];
}

export interface DashboardData {
  profile: ArtistProfile;
  stats: DashboardStats;
  works: Work[];
  recordings: Work[];
  fetchedAt: Date;
}

// ACUM API response types
export namespace AcumApi {
  export interface CreatorBean {
    type: string;
    creatorHebName: string;
    creatorEngName: string;
    creatorIpBaseNumber: string;
    creatorIsZky: boolean;
    creatorNameIsForeign: boolean;
    creatorNameIsHebrew: boolean;
  }

  export interface PerformerBean {
    type: string;
    number: string;
    performerHebName: string;
    performerEngName: string;
    searchTitleIsForeign: boolean;
    performerNameIsForeign: boolean;
    performerNameIsHebrew: boolean;
  }

  export interface SubSummaryBean {
    type: string;
    total: string;
  }

  export interface WorkBean {
    type: string;
    fullWorkId: string;
    work_id: string;
    workNumber: string;
    workLanguage: string;
    versionNumber: string;
    searchTitle?: string;
    searchTitleIsForeign: boolean;
    workHebName: string;
    workEngName: string;
    workIsForeign: boolean;
    workNameIsForeign: boolean;
    pool: string;
    registration_date: string;
    publication_date: string;
    workVersions?: SubSummaryBean;
    workAlbums?: SubSummaryBean;
    authors?: CreatorBean[];
    composers?: CreatorBean[];
    arrangers?: CreatorBean[];
    performer?: PerformerBean;
    time?: string;
    isWork: string;
    isVersion: string;
    isMedley: string;
    isTranslated: string;
    translatedVersionIsForeign: boolean;
    youtubeId?: string;
    rightsPercent?: string;
    workId: string;
    workType: string;
    userOwnWork: boolean;
  }

  export interface ResultTypeInfo {
    resultTypeKey: string;
    count: number;
    pageResults: WorkBean[];
  }

  export interface SearchDBResponse {
    type: string;
    resultTypeKeySelected: string;
    resultTypeInfos: ResultTypeInfo[];
    personHebName?: string;
    personEngName?: string;
    recordingCompanyHebName?: string;
    recordingCompanyEngName?: string;
    artistIpBaseNumber?: string;
    artistIpnNumber?: string;
    artistIpnCaeQuality?: string;
  }

  export interface ApiResponse {
    errorCode: number;
    errorDescription: string;
    data: SearchDBResponse;
  }
}

// IFPI scraped data types
export namespace IfpiData {
  export interface Recording {
    performer: string;
    recordingName: string;
    notes?: string;
    album?: string;
    representedBy?: string;
    hasAudioLicense: boolean;
    hasAudioVisualLicense: boolean;
  }

  export interface SearchResult {
    query: {
      artist?: string;
      song?: string;
      album?: string;
    };
    results: Recording[];
    totalPages: number;
    currentPage: number;
  }
}
