export default function Footer() {
  return (
    <footer className="mt-10 max-w-2xl space-y-2 text-sm leading-relaxed ui-text-subtle">
      <p>
        Results come from <a className="ui-link" href="https://wpt.fyi/" target="_blank" rel="noopener noreferrer">wpt.fyi</a>. Only runs
        where all five browsers tested the same revision are compared, which is why the latest one can be a few days old. Chrome, Edge,
        Firefox and Safari are their experimental builds.
      </p>
      <p>
        A test without subtests counts as one. Totals differ slightly between browsers because not every test reports the same number of
        subtests everywhere. This is an independent project, not run by the Ladybird Browser Initiative.
      </p>
    </footer>
  );
}
