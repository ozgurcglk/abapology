import * as assert from 'node:assert/strict';

import * as vscode from 'vscode';

import { RuleEngine } from '../../src/rules/engine';
import { createRuleRegistry } from '../../src/rules/registry';

suite('ABAP rule engine', () => {
  test('detects initial MVP security findings', () => {
    const source = [
      "DATA password TYPE string VALUE 'secret123'.",
      'SELECT * FROM usr02 WHERE (lv_where).',
      'EXEC SQL.',
      'ENDEXEC.',
      "CALL TRANSACTION 'SU01' WITHOUT AUTHORITY-CHECK.",
      "OPEN DATASET lv_path FOR INPUT IN TEXT MODE ENCODING DEFAULT.",
      "INSERT REPORT lv_report FROM lt_source.",
      "CALL FUNCTION 'RFC_PING' DESTINATION (lv_dest).",
      "CALL TRANSFORMATION id SOURCE XML lv_xml RESULT root = DATA(lv_root).",
      "MESSAGE lv_input TYPE 'E'.",
      'TRY.',
      "  DATA(lv_value) = 'x'.",
      'CATCH cx_root.',
      'ENDTRY.',
      'SELECT * FROM mara CLIENT SPECIFIED INTO TABLE @DATA(lt_mara).'
    ].join('\n');

    const engine = new RuleEngine(createRuleRegistry());
    const findings = engine.run(vscode.Uri.file('fixture.abap'), source, []);
    const ruleIds = findings.map((finding) => finding.ruleId);

    assert.ok(ruleIds.includes('ABAP-SEC-001'));
    assert.ok(ruleIds.includes('ABAP-SEC-002'));
    assert.ok(ruleIds.includes('ABAP-SEC-003'));
    assert.ok(ruleIds.includes('ABAP-SEC-004'));
    assert.ok(ruleIds.includes('ABAP-SEC-005'));
    assert.ok(ruleIds.includes('ABAP-SEC-006'));
    assert.ok(ruleIds.includes('ABAP-SEC-007'));
    assert.ok(ruleIds.includes('ABAP-SEC-008'));
    assert.ok(ruleIds.includes('ABAP-SEC-009'));
    assert.ok(ruleIds.includes('ABAP-SEC-010'));
    assert.ok(ruleIds.includes('ABAP-SEC-011'));
    assert.ok(ruleIds.includes('ABAP-SEC-012'));
  });

  test('supports inline abapology-ignore suppressions', () => {
    const source = [
      '" #abapology-ignore: ABAP-SEC-002',
      'EXEC SQL.',
      'ENDEXEC.'
    ].join('\n');

    const engine = new RuleEngine(createRuleRegistry());
    const findings = engine.run(vscode.Uri.file('fixture.abap'), source, []);

    assert.equal(findings.some((finding) => finding.ruleId === 'ABAP-SEC-002'), false);
  });
});
