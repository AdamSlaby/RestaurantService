import {PageNavigation} from '../app/service/page-navigation';

export interface PageLoad {
  method: 'replace' | 'assign';
  url: string;
}

/** Records full-page navigations instead of performing them, which would unload the test runner. */
export class FakePageNavigation implements PageNavigation {
  readonly pageLoads: PageLoad[] = [];

  replace(url: string): void {
    this.pageLoads.push({method: 'replace', url});
  }

  assign(url: string): void {
    this.pageLoads.push({method: 'assign', url});
  }
}
