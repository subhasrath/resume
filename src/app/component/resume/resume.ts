
import {
  AfterViewInit,
  Component,
  HostListener,
  OnDestroy,
  PLATFORM_ID,
  inject,
  signal,
  computed,
} from '@angular/core';

import { CommonModule, isPlatformBrowser } from '@angular/common';

import {
  LucideSun,
  LucideMoon,
  LucideMenu,
  LucideX,
  LucideMail,
  LucidePhone,
  LucideMapPin,
  LucideDownload,
  LucideArrowUpRight,
} from '@lucide/angular';

import { ResumeService } from '../../services/resume';

@Component({
  selector: 'app-resume',
  standalone: true,
  imports: [
    CommonModule, LucideSun,
    LucideMoon,
  LucideMenu,
  LucideX,
  LucideMail,
  LucidePhone,
  LucideMapPin,
  LucideDownload,
  LucideArrowUpRight,
  ],
  templateUrl: './resume.html',
  styleUrl: './resume.css',
})
export class Resume implements AfterViewInit, OnDestroy {
  private readonly resumeService = inject(ResumeService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly resume = this.resumeService.resume;
  readonly loading = this.resumeService.loading;
  readonly loadError = this.resumeService.loadError;

  readonly menuOpen = signal(false);
  readonly darkMode = signal(true);
  readonly activeSection = signal('home');
  readonly scrollProgress = signal(0);
  readonly typedRole = signal('');

  readonly currentYear = new Date().getFullYear();

  // Professional experience started in January 2022.
  readonly experienceYears = computed(() => {
    const start = new Date(2022, 0, 1);
    const now = new Date();

    const months =
      (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth());

    return Math.max(0, Math.floor(months / 12));
  });

  private revealObserver?: IntersectionObserver;
  private sectionObserver?: IntersectionObserver;
  private mutationObserver?: MutationObserver;

  private typingTimer?: ReturnType<typeof setTimeout>;
  private destroyed = false;

  private readonly observedElements = new WeakSet<Element>();

  private readonly roles = [
    'enterprise applications',
    'Java & Spring solutions',
    'Angular interfaces',
    'web applications',
  ];

  constructor() {
    if (this.isBrowser) {
      this.initializeTheme();
    }
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) {
      return;
    }

    this.setupRevealObserver();
    this.setupSectionObserver();
    this.setupMutationObserver();

    this.startTypingAnimation();
    this.updateScrollProgress();
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    this.revealObserver?.disconnect();
    this.sectionObserver?.disconnect();
    this.mutationObserver?.disconnect();

    if (this.typingTimer) {
      clearTimeout(this.typingTimer);
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.isBrowser) {
      this.updateScrollProgress();
    }
  }

  toggleMenu(): void {
    this.menuOpen.update(value => !value);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  toggleTheme(): void {
    this.darkMode.update(value => !value);

    this.saveTheme();
  }

  scrollTo(id: string): void {
    if (!this.isBrowser) {
      return;
    }

    this.closeMenu();

    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
  }

  initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase();
  }

  retryLoading(): void {
  this.resumeService.loadResumeData();
}

  private initializeTheme(): void {
    try {
      const savedTheme = localStorage.getItem('resume-theme');

      if (savedTheme === 'dark') {
        this.darkMode.set(true);
      } else if (savedTheme === 'light') {
        this.darkMode.set(false);
      } else {
        this.darkMode.set(
          window.matchMedia('(prefers-color-scheme: dark)').matches
        );
      }
    } catch {
      this.darkMode.set(true);
    }
  }

  private saveTheme(): void {
    if (!this.isBrowser) {
      return;
    }

    try {
      localStorage.setItem(
        'resume-theme',
        this.darkMode() ? 'dark' : 'light'
      );
    } catch (error) {
      console.warn('Unable to save theme preference:', error);
    }
  }

  private updateScrollProgress(): void {
    const height =
      document.documentElement.scrollHeight - window.innerHeight;

    const progress =
      height > 0 ? (window.scrollY / height) * 100 : 0;

    this.scrollProgress.set(
      Math.min(100, Math.max(0, progress))
    );
  }

  private setupRevealObserver(): void {
    if (typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll('.reveal').forEach(element => {
        element.classList.add('is-visible');
      });

      return;
    }

    this.revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.revealObserver?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -55px 0px',
      }
    );

    this.observeRevealElements();
  }

  private observeRevealElements(): void {
    if (!this.revealObserver) {
      return;
    }

    document.querySelectorAll('.reveal').forEach(element => {
      if (!this.observedElements.has(element)) {
        this.observedElements.add(element);
        this.revealObserver?.observe(element);
      }
    });
  }

  private setupMutationObserver(): void {
    if (typeof MutationObserver === 'undefined') {
      return;
    }

    this.mutationObserver = new MutationObserver(() => {
      this.observeRevealElements();
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private setupSectionObserver(): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.sectionObserver = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort(
            (a, b) => b.intersectionRatio - a.intersectionRatio
          )[0];

        if (visible?.target.id) {
          this.activeSection.set(visible.target.id);
        }
      },
      {
        threshold: [0.15, 0.3, 0.5],
        rootMargin: '-12% 0px -58% 0px',
      }
    );

    document.querySelectorAll('main section[id]').forEach(section => {
      this.sectionObserver?.observe(section);
    });
  }

  private startTypingAnimation(): void {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reducedMotion) {
      this.typedRole.set(this.roles[0]);
      return;
    }

    let roleIndex = 0;
    let characterIndex = 0;
    let deleting = false;

    const tick = () => {
      if (this.destroyed) {
        return;
      }

      const role = this.roles[roleIndex];

      characterIndex += deleting ? -1 : 1;

      this.typedRole.set(role.slice(0, characterIndex));

      let delay = deleting ? 42 : 72;

      if (!deleting && characterIndex === role.length) {
        deleting = true;
        delay = 1400;
      } else if (deleting && characterIndex === 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % this.roles.length;
        delay = 300;
      }

      this.typingTimer = setTimeout(tick, delay);
    };

    tick();
  }
}
