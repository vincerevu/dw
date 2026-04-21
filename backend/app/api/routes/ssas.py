from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from app.api.models import (
    CubeListResponse, CubeInfo, CubeStructureResponse,
    MDXQueryRequest, QueryResultResponse, CellsetResultResponse,
    RollUpRequest, DrillDownRequest, SliceRequest, DiceRequest, PivotRequest,
    HealthResponse, MDXPreviewResponse
)

class MemberListRequest(BaseModel):
    cube_name: str
    level_unique_name: str

class MemberChildrenRequest(BaseModel):
    cube_name: str
    member_unique_name: str

from app.ssas.connection import ssas_manager
from app.ssas.metadata import metadata_service
from app.ssas.query_executor import query_executor
from app.ssas.mdx_builder import mdx_builder, MDXFilter

router = APIRouter(prefix="/api/ssas", tags=["SSAS"])

@router.get("/health", response_model=HealthResponse)
async def health_check():
    ok = ssas_manager.test_connection()
    return HealthResponse(status="healthy" if ok else "unhealthy", ssas_connected=ok, message="OK" if ok else "Fail")

@router.get("/cubes", response_model=CubeListResponse)
async def get_cubes():
    data = metadata_service.get_cubes()
    cubes = [CubeInfo(**c) for c in data]
    return CubeListResponse(cubes=cubes, count=len(cubes))

@router.post("/metadata/members")
async def get_members(request: MemberListRequest):
    try:
        return metadata_service.get_members(request.cube_name, request.level_unique_name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/metadata/children")
async def get_children(request: MemberChildrenRequest):
    try:
        return metadata_service.get_children(request.cube_name, request.member_unique_name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/cubes/{cube_name}/structure", response_model=CubeStructureResponse)
async def get_cube_structure(cube_name: str):
    return CubeStructureResponse(**metadata_service.get_cube_structure(cube_name))

@router.get("/cubes/{cube_name}/dimensions")
async def get_dimensions(cube_name: str):
    dims = metadata_service.get_dimensions(cube_name)
    return {"dimensions": dims, "count": len(dims)}

@router.get("/cubes/{cube_name}/measures")
async def get_measures(cube_name: str):
    meas = metadata_service.get_measures(cube_name)
    return {"measures": meas, "count": len(meas)}

@router.post("/query/execute")
async def execute_query(request: MDXQueryRequest):
    if request.format == "cellset":
        return CellsetResultResponse(**query_executor.execute_mdx_with_cellset(request.mdx_query))
    return QueryResultResponse(**query_executor.execute_mdx(request.mdx_query))

# Helper to build and execute/preview
async def _handle_op(builder_func, execute: bool = True, **kwargs):
    mdx = builder_func(**kwargs)
    if not execute:
        return MDXPreviewResponse(mdx=mdx)
    result = query_executor.execute_mdx(mdx)
    return QueryResultResponse(**result, mdx=mdx)

@router.post("/operations/rollup")
async def rollup(request: RollUpRequest):
    return await _handle_op(mdx_builder.build_rollup_query, 
                           cube_name=request.cube_name, measures=request.measures, 
                           dimension=request.dimension, hierarchy=request.hierarchy, to_level=request.to_level)

@router.post("/operations/drilldown")
async def drilldown(request: DrillDownRequest):
    return await _handle_op(mdx_builder.build_drilldown_query,
                           cube_name=request.cube_name, measures=request.measures,
                           dimension=request.dimension, hierarchy=request.hierarchy, parent_member=request.parent_member)

@router.post("/operations/slice")
async def slice_op(request: SliceRequest):
    return await _handle_op(mdx_builder.build_slice_query,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy,
                           slice_dimension=request.slice_dimension, slice_hierarchy=request.slice_hierarchy, 
                           slice_member=request.slice_member, row_level=request.row_level,
                           slice_level=request.slice_level)

@router.post("/operations/dice")
async def dice(request: DiceRequest):
    flts = [MDXFilter(f.dimension, f.hierarchy, f.member) for f in request.filters]
    return await _handle_op(mdx_builder.build_dice_query,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy, 
                           filters=flts, row_level=request.row_level)

@router.post("/operations/pivot")
async def pivot(request: PivotRequest):
    return await _handle_op(mdx_builder.build_pivot_query,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy,
                           column_dimension=request.column_dimension, column_hierarchy=request.column_hierarchy,
                           row_level=request.row_level, column_level=request.column_level)

# Preview Routes using the same helper
@router.post("/operations/rollup/preview")
async def rollup_preview(request: RollUpRequest):
    return await _handle_op(mdx_builder.build_rollup_query, execute=False,
                           cube_name=request.cube_name, measures=request.measures, 
                           dimension=request.dimension, hierarchy=request.hierarchy, to_level=request.to_level)

@router.post("/operations/drilldown/preview")
async def drilldown_preview(request: DrillDownRequest):
    return await _handle_op(mdx_builder.build_drilldown_query, execute=False,
                           cube_name=request.cube_name, measures=request.measures,
                           dimension=request.dimension, hierarchy=request.hierarchy, parent_member=request.parent_member)

@router.post("/operations/slice/preview")
async def slice_preview(request: SliceRequest):
    return await _handle_op(mdx_builder.build_slice_query, execute=False,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy,
                           slice_dimension=request.slice_dimension, slice_hierarchy=request.slice_hierarchy, 
                           slice_member=request.slice_member, row_level=request.row_level,
                           slice_level=request.slice_level)

@router.post("/operations/dice/preview")
async def dice_preview(request: DiceRequest):
    flts = [MDXFilter(f.dimension, f.hierarchy, f.member) for f in request.filters]
    return await _handle_op(mdx_builder.build_dice_query, execute=False,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy, 
                           filters=flts, row_level=request.row_level)

@router.post("/operations/pivot/preview")
async def pivot_preview(request: PivotRequest):
    return await _handle_op(mdx_builder.build_pivot_query, execute=False,
                           cube_name=request.cube_name, measures=request.measures,
                           row_dimension=request.row_dimension, row_hierarchy=request.row_hierarchy,
                           column_dimension=request.column_dimension, column_hierarchy=request.column_hierarchy,
                           row_level=request.row_level, column_level=request.column_level)
