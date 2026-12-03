
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ResumeData } from '../models/resume-model';

@Injectable({
  providedIn: 'root',
})
export class ResumeService {
  private readonly http = inject(HttpClient);

  readonly loading = signal(true);
  readonly loadError = signal(false);

  readonly resume = signal<ResumeData>({
    personal: {
      name: '',
      shortName: '',
      title: '',
      location: '',
      email: '',
      phone: '',
      github: '',
      linkedin: '',
      resumeUrl: '',
      summary: '',
      availability: '',
    },
    experience: [],
    skills: [],
    projects: [],
    education: [],
    languages: [],
    interests: [],
  });

  constructor() {
    this.loadResumeData();
  }

  loadResumeData(): void {
    this.loading.set(true);
    this.loadError.set(false);

    this.http
      .get<ResumeData>('assets/data/resume.json')
      .subscribe({
        next: data => {
          this.resume.set(data);
          this.loading.set(false);
        },
        error: error => {
          console.error('Failed to load resume data:', error);

          this.loadError.set(true);
          this.loading.set(false);
        },
      });
  }
}
