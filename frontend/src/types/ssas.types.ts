/**
 * TypeScript types for SSAS OLAP operations
 */

export interface CubeInfo {
  cube_name: string;
  cube_caption: string;
  description: string;
  grain?: string;
  last_updated?: string;
}

export interface Level {
  level_name: string;
  level_unique_name: string;
  level_caption: string;
  level_number: number;
  cardinality: number;
}

export interface Member {
  caption: string;
  unique_name: string;
  level_depth: number;
}

export interface Hierarchy {
  hierarchy_name: string;
  hierarchy_unique_name: string;
  hierarchy_caption: string;
  cardinality: number;
  levels: Level[];
}

export interface Dimension {
  dimension_name: string;
  dimension_unique_name: string;
  dimension_caption: string;
  dimension_type: number;
  cardinality: number;
  hierarchies: Hierarchy[];
}

export interface Measure {
  measure_name: string;
  measure_unique_name: string;
  measure_caption: string;
  aggregator: number;
}

export interface CubeStructure {
  cube_name: string;
  dimensions: Dimension[];
  measures: Measure[];
}

export interface QueryResult {
  columns: string[];
  rows: Record<string, any>[];
  row_count: number;
  mdx?: string;
}

export interface MDXPreviewResponse {
  mdx: string;
}

export interface MDXFilter {
  dimension: string;
  hierarchy: string;
  member: string;
}

export interface RollUpRequest {
  cube_name: string;
  measures: string[];
  dimension: string;
  hierarchy: string;
  to_level: string;
}

export interface DrillDownRequest {
  cube_name: string;
  measures: string[];
  dimension: string;
  hierarchy: string;
  parent_member: string;
}

export interface SliceRequest {
  cube_name: string;
  measures: string[];
  row_dimension: string;
  row_hierarchy: string;
  row_level?: string;
  slice_dimension: string;
  slice_hierarchy: string;
  slice_level?: string;
  slice_member: string;
}

export interface DiceRequest {
  cube_name: string;
  measures: string[];
  row_dimension: string;
  row_hierarchy: string;
  row_level?: string;
  filters: MDXFilter[];
}

export interface PivotRequest {
  cube_name: string;
  measures: string[];
  row_dimension: string;
  row_hierarchy: string;
  row_level?: string;
  column_dimension: string;
  column_hierarchy: string;
  column_level?: string;
}

export interface HealthResponse {
  status: string;
  ssas_connected: boolean;
  message?: string;
}

export interface APIError {
  error: string;
  detail?: string;
}
