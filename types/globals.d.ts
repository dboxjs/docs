/// <reference path="../vendor/dbox/index.d.ts" />
/// <reference types="d3" />
// @types/d3 4 already declares the d3 global (export as namespace d3); a second
// declare const d3 here fails with TS2451, so this reference is what puts it in scope.
