import type {
  Reporter, FullConfig, Suite, TestCase, TestResult, FullResult,
} from '@playwright/test/reporter';

class SummaryReporter implements Reporter {
  private passed = 0;
  private failed = 0;
  private skipped = 0;
  private failedTests: string[] = [];

  onBegin(_config: FullConfig, suite: Suite) {
    console.log(`\n[SummaryReporter] Total tests to run: ${suite.allTests().length}`);
  }

  onTestEnd(test: TestCase, result: TestResult) {
    switch (result.status) {
      case 'passed':
        this.passed++;
        break;
      case 'skipped':
        this.skipped++;
        break;
      default:
        this.failed++;
        this.failedTests.push(test.title);
    }
  }

  onEnd(result: FullResult) {
    console.log('\n[SummaryReporter] Summary:');
    console.log(`  Passed:  ${this.passed}`);
    console.log(`  Failed:  ${this.failed}`);
    console.log(`  Skipped: ${this.skipped}`);

    if (this.failedTests.length > 0) {
      console.log('\n[SummaryReporter] Failed tests:');
      this.failedTests.forEach((title) => console.log(`  - ${title}`));
    }

    console.log(`\n[SummaryReporter] Overall status: ${result.status}\n`);
  }
}

export default SummaryReporter;
