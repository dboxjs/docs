// @ts-check
// d3 v5+ code run against d3 v4 must fail the type check.
// @ts-expect-error d3.csv has no promise form in d3 v4
d3.csv('data.csv').then(function () {});
