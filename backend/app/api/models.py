from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class CubeInfo(BaseModel):
    cube_name: str
    cube_caption: str
    description: str
    last_updated: Optional[str] = None
    grain: Optional[str] = None

class CubeListResponse(BaseModel):
    cubes: List[CubeInfo]

class Level(BaseModel):
    level_name: str
    level_unique_name: str
    level_caption: str
    level_number: int
    cardinality: int

class HierarchyModel(BaseModel):
    hierarchy_name: str
    hierarchy_unique_name: str
    hierarchy_caption: str
    cardinality: int
    levels: List[Level]

class DimensionModel(BaseModel):
    dimension_name: str
    dimension_unique_name: str
    dimension_caption: str
    dimension_type: int
    cardinality: int
    hierarchies: List[HierarchyModel]

class MeasureModel(BaseModel):
    measure_name: str
    measure_unique_name: str
    measure_caption: str
    aggregator: int

class CubeStructureResponse(BaseModel):
    cube_name: str
    dimensions: List[DimensionModel]
    measures: List[MeasureModel]

class MDXQueryRequest(BaseModel):
    mdx_query: str
    format: Optional[str] = "tabular"

class QueryResultResponse(BaseModel):
    columns: List[str]
    rows: List[Dict[str, Any]]
    row_count: int
    mdx: Optional[str] = None

class CellsetResultResponse(BaseModel):
    column_headers: List[str]
    row_headers: List[str]
    data: List[List[Any]]
    row_count: int
    column_count: int
    mdx: Optional[str] = None

class MDXPreviewResponse(BaseModel):
    mdx: str

class MDXFilter(BaseModel):
    dimension: str
    hierarchy: str
    member: str

class RollUpRequest(BaseModel):
    cube_name: str
    measures: List[str]
    dimension: str
    hierarchy: str
    to_level: str

class DrillDownRequest(BaseModel):
    cube_name: str
    measures: List[str]
    dimension: str
    hierarchy: str
    parent_member: str

class SliceRequest(BaseModel):
    cube_name: str
    measures: List[str]
    row_dimension: str
    row_hierarchy: str
    row_level: Optional[str] = None
    slice_dimension: str
    slice_hierarchy: str
    slice_level: Optional[str] = None
    slice_member: str

class DiceRequest(BaseModel):
    cube_name: str
    measures: List[str]
    row_dimension: str
    row_hierarchy: str
    row_level: Optional[str] = None
    filters: List[MDXFilter]

class PivotRequest(BaseModel):
    cube_name: str
    measures: List[str]
    row_dimension: str
    row_hierarchy: str
    row_level: Optional[str] = None
    column_dimension: str
    column_hierarchy: str
    column_level: Optional[str] = None

class HealthResponse(BaseModel):
    status: str
    ssas_connected: bool
    message: Optional[str] = None

class PreviewRequest(BaseModel):
    cube_name: str
    measures: List[str]
    dimension: Optional[str] = None
    hierarchy: Optional[str] = None
    level: Optional[str] = None
    member: Optional[str] = None
    row_dimension: Optional[str] = None
    row_hierarchy: Optional[str] = None
    row_level: Optional[str] = None
    slice_dimension: Optional[str] = None
    slice_hierarchy: Optional[str] = None
    slice_level: Optional[str] = None
    slice_member: Optional[str] = None
    column_dimension: Optional[str] = None
    column_hierarchy: Optional[str] = None
    column_level: Optional[str] = None
    filters: Optional[List[MDXFilter]] = None
