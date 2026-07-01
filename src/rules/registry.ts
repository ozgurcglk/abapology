import { abapSec001DynamicWhere } from './abap/abapSec001DynamicWhere';
import { abapSec002ExecSql } from './abap/abapSec002ExecSql';
import { abapSec003MissingAuthorityCheck } from './abap/abapSec003MissingAuthorityCheck';
import { abapSec004HardcodedCredential } from './abap/abapSec004HardcodedCredential';
import { abapSec005CallTransactionNoAuth } from './abap/abapSec005CallTransactionNoAuth';
import { abapSec006OpenDataset } from './abap/abapSec006OpenDataset';
import { abapSec007DynamicCodeGeneration } from './abap/abapSec007DynamicCodeGeneration';
import { abapSec008DynamicDestination } from './abap/abapSec008DynamicDestination';
import { abapSec009CallTransformation } from './abap/abapSec009CallTransformation';
import { abapSec010MessageUserInput } from './abap/abapSec010MessageUserInput';
import { abapSec011EmptyCatch } from './abap/abapSec011EmptyCatch';
import { abapSec012ClientSpecified } from './abap/abapSec012ClientSpecified';
import type { Rule } from './types';

export function createRuleRegistry(): readonly Rule[] {
  return Object.freeze([
    abapSec001DynamicWhere,
    abapSec002ExecSql,
    abapSec003MissingAuthorityCheck,
    abapSec004HardcodedCredential,
    abapSec005CallTransactionNoAuth,
    abapSec006OpenDataset,
    abapSec007DynamicCodeGeneration,
    abapSec008DynamicDestination,
    abapSec009CallTransformation,
    abapSec010MessageUserInput,
    abapSec011EmptyCatch,
    abapSec012ClientSpecified
  ]);
}
