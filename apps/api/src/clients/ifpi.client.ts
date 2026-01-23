import { Injectable } from '@nestjs/common';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { IfpiData, Work, Creator, SearchResult } from '@whereismymusic/shared';

const BASE_URL = 'https://ifpi.co.il';

export interface IfpiSearchParams {
  artist?: string;
  song?: string;
  album?: string;
  page?: number;
  exactMatch?: boolean;
}

@Injectable()
export class IfpiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = BASE_URL;
  }

  async search(params: IfpiSearchParams): Promise<SearchResult> {
    const allRecordings: IfpiData.Recording[] = [];
    let currentPage = params.page || 1;
    let totalPages = 1;

    const firstPageResult = await this.fetchPage({
      ...params,
      page: currentPage,
    });
    allRecordings.push(...firstPageResult.results);
    totalPages = firstPageResult.totalPages;

    if (!params.page && totalPages > 1) {
      for (let page = 2; page <= totalPages; page++) {
        const pageResult = await this.fetchPage({ ...params, page });
        allRecordings.push(...pageResult.results);
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    const works = this.transformResults(allRecordings);
    const queryString = [params.artist, params.song, params.album]
      .filter(Boolean)
      .join(' - ');

    return {
      source: 'ifpi',
      query: queryString,
      totalResults: works.length,
      works,
      fetchedAt: new Date(),
    };
  }

  private async fetchPage(
    params: IfpiSearchParams,
  ): Promise<IfpiData.SearchResult> {
    const queryParams = new URLSearchParams();
    queryParams.set('artist', params.artist || '');
    queryParams.set('song', params.song || '');
    queryParams.set('album', params.album || '');
    if (params.page && params.page > 1) {
      queryParams.set('page', params.page.toString());
    }

    const url = `${this.baseUrl}/search.asp?${queryParams.toString()}`;

    const response = await fetch(url, {
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      throw new Error(
        `IFPI request error: ${response.status} ${response.statusText}`,
      );
    }

    const html = await response.text();
    return this.parseSearchResults(html, params);
  }

  private parseSearchResults(
    html: string,
    params: IfpiSearchParams,
  ): IfpiData.SearchResult {
    const $ = cheerio.load(html);
    const results: IfpiData.Recording[] = [];

    const allDivs = $(
      'div[style*="float:left"][style*="width:100%"][style*="color:#333336"]',
    ).toArray();

    let inResultsSection = false;

    for (const div of allDivs) {
      const $div = $(div);
      const text = $div.text();

      if (text.includes('פרטי היצירה') || text.includes('המבצע')) {
        inResultsSection = true;
        continue;
      }

      if (
        text.includes('תוצאות חיפוש') ||
        $div.find('div[onclick]').length > 0
      ) {
        continue;
      }

      if (!inResultsSection) continue;

      const columns = $div.children('div[style*="float:right"]').toArray();

      if (columns.length >= 5) {
        const performer = $(columns[0]).text().trim();
        const recordingName = $(columns[1]).text().trim();
        const notes = $(columns[2]).text().trim();
        const album = $(columns[3]).text().trim();
        const representedBy = $(columns[4]).text().trim();

        const hasAudioLicense =
          $div.find('img[src*="true"]').length > 0 ||
          $div.find('div:contains("לחץ לקבלת פירוט")').length > 0;
        const hasAudioVisualLicense =
          $div.find('img[src*="true"]').length > 1;

        if (performer || recordingName) {
          results.push({
            performer,
            recordingName,
            notes: notes || undefined,
            album: album || undefined,
            representedBy:
              representedBy.replace(/לחץ לקבלת פירוט/g, '').trim() || undefined,
            hasAudioLicense,
            hasAudioVisualLicense,
          });
        }
      }
    }

    if (results.length === 0) {
      const resultDivs = $(
        'div[style*="font-family:OpenSansRegular"]',
      ).toArray();

      for (const div of resultDivs) {
        const $row = $(div).closest('div[style*="width:100%"]');
        const columns = $row.find('> div[style*="float:right"]').toArray();

        if (columns.length >= 4) {
          const performer = $(columns[0]).text().trim();
          const recordingName = $(columns[1]).text().trim();

          if (performer && recordingName && !performer.includes('המבצע')) {
            results.push({
              performer,
              recordingName,
              notes: columns[2] ? $(columns[2]).text().trim() : undefined,
              album: columns[3] ? $(columns[3]).text().trim() : undefined,
              representedBy: columns[4]
                ? $(columns[4]).text().trim()
                : undefined,
              hasAudioLicense: true,
              hasAudioVisualLicense: true,
            });
          }
        }
      }
    }

    if (results.length === 0) {
      const rowPattern =
        /<div[^>]*style="[^"]*float:right;width:13%[^"]*"[^>]*>([^<]*)<\/div>\s*<div[^>]*style="[^"]*float:right;width:15%[^"]*"[^>]*>([^<]*)<\/div>/g;
      let match;

      while ((match = rowPattern.exec(html)) !== null) {
        const performer = match[1].trim();
        const recordingName = match[2].trim();

        if (
          performer &&
          recordingName &&
          !performer.includes('המבצע') &&
          !performer.includes('פרטי')
        ) {
          results.push({
            performer,
            recordingName,
            hasAudioLicense: true,
            hasAudioVisualLicense: true,
          });
        }
      }
    }

    let totalPages = 1;
    const paginationMatch = html.match(/onclick="goPage\((\d+)\)"/g);
    if (paginationMatch) {
      const pageNumbers = paginationMatch
        .map((m) => parseInt(m.match(/\d+/)?.[0] || '1', 10))
        .filter((n) => !isNaN(n));
      if (pageNumbers.length > 0) {
        totalPages = Math.max(...pageNumbers);
      }
    }

    return {
      query: {
        artist: params.artist,
        song: params.song,
        album: params.album,
      },
      results,
      totalPages,
      currentPage: params.page || 1,
    };
  }

  private transformResults(recordings: IfpiData.Recording[]): Work[] {
    return recordings.map((recording, index) =>
      this.transformRecording(recording, index),
    );
  }

  private transformRecording(
    recording: IfpiData.Recording,
    index: number,
  ): Work {
    const performers: Creator[] = [];
    const creators: Creator[] = [];

    if (recording.performer) {
      const performerNames = recording.performer.split(',').map((p) => p.trim());
      for (const name of performerNames) {
        if (name) {
          performers.push({
            nameHebrew: name,
            nameEnglish: '',
            role: 'performer',
          });
        }
      }
    }

    if (recording.notes) {
      const featMatch = recording.notes.match(
        /(?:עם|feat\.?|featuring)\s+(.+)/i,
      );
      if (featMatch) {
        performers.push({
          nameHebrew: featMatch[1].trim(),
          nameEnglish: '',
          role: 'performer',
        });
      }
    }

    return {
      id: `ifpi-${index}-${this.hashString(recording.performer + recording.recordingName)}`,
      source: 'ifpi',
      titleHebrew: recording.recordingName,
      titleEnglish: this.isEnglish(recording.recordingName)
        ? recording.recordingName
        : undefined,
      creators,
      performers,
      albums: recording.album ? [recording.album] : undefined,
      pool: recording.representedBy,
      rawData: recording,
    };
  }

  private isEnglish(text: string): boolean {
    const englishChars = text.match(/[a-zA-Z]/g);
    return englishChars !== null && englishChars.length > text.length / 2;
  }

  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }
}
