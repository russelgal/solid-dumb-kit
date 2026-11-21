export { OdataClient, createOdataClient, OdataError, toBase64, odataString, parseODataError, byKey, type OdataClientOptions, type OdataListResponse, type OdataParams, } from './odataClient';
export { OdataMetadata, parseMetadata, baseSet, type OdataProperty, type OdataEntityType } from './metadata';
export { entity, extend, table, checkEntity, checkEntities, type OnecEntity, type Fields, type FieldsOf, type FieldKind, type FieldSpec, type EntitySpec, type ContractIssue, } from './entity';
export { createQuery, OnecQuery, odataDate, between, eqGuid, anyGuid, eqText, anyText, eqRecorder, all, chunkForUrl, recordTypeOf, recorderType, type Body, type OdataDateValue, } from './query';
export * from './ut11';
