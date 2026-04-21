from typing import List, Dict, Any
import json
import os
from app.ssas.connection import ssas_manager, ADOMD_AVAILABLE
from app.ssas.query_executor import query_executor

if ADOMD_AVAILABLE:
    from Microsoft.AnalysisServices.AdomdClient import AdomdRestrictionCollection

class SSASMetadataService:
    def _get_schema(self, schema_name, restrictions=None):
        return ssas_manager.get_connection().GetSchemaDataSet(schema_name, restrictions)

    def get_cubes(self) -> List[Dict[str, Any]]:
        if not ADOMD_AVAILABLE: return []
        try:
            schema = self._get_schema("MDSCHEMA_CUBES")
            cubes = []
            static_meta = self._load_static_metadata()
            
            for r in schema.Tables[0].Rows:
                if r["CUBE_SOURCE"] == 1:
                    cube_name = str(r["CUBE_NAME"])
                    cube_data = {
                        "cube_name": cube_name,
                        "cube_caption": str(r["CUBE_CAPTION"] or r["CUBE_NAME"]),
                        "description": str(r["DESCRIPTION"] or ""),
                        "last_updated": str(r["LAST_SCHEMA_UPDATE"]) if r["LAST_SCHEMA_UPDATE"] else None
                    }
                    # Merge with static metadata if available
                    if cube_name in static_meta:
                        s = static_meta[cube_name]
                        if "description" in s: cube_data["description"] = s["description"]
                        if "grain" in s: cube_data["grain"] = s["grain"]
                    
                    cubes.append(cube_data)
            return cubes
        except Exception as e: raise RuntimeError(f"Failed to get cubes: {e}")

    def _load_static_metadata(self) -> Dict[str, Any]:
        """Load metadata from metadata.json to override/supplement SSAS descriptions"""
        try:
            # Check multiple potential locations for metadata.json
            paths = [
                os.path.join(os.getcwd(), "metadata.json"),
                os.path.join(os.getcwd(), "..", "metadata.json"),
                "d:\\DW\\metadata.json"
            ]
            for path in paths:
                if os.path.exists(path):
                    with open(path, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        return {c["cube_name"]: c for c in data}
            return {}
        except Exception as e:
            print(f"Warning: Failed to load static metadata: {e}")
            return {}

    def get_dimensions(self, cube: str) -> List[Dict[str, Any]]:
        if not ADOMD_AVAILABLE: return []
        try:
            res = AdomdRestrictionCollection()
            res.Add("CUBE_NAME", cube)
            schema = self._get_schema("MDSCHEMA_DIMENSIONS", res)
            return [{
                "dimension_name": str(r["DIMENSION_NAME"]),
                "dimension_unique_name": str(r["DIMENSION_UNIQUE_NAME"]),
                "dimension_caption": str(r["DIMENSION_CAPTION"] or r["DIMENSION_NAME"]),
                "dimension_type": int(r["DIMENSION_TYPE"]),
                "cardinality": int(r["DIMENSION_CARDINALITY"] or 0)
            } for r in schema.Tables[0].Rows if r["DIMENSION_TYPE"] != 2]
        except Exception as e: raise RuntimeError(f"Failed to get dimensions: {e}")

    def get_measures(self, cube: str) -> List[Dict[str, Any]]:
        if not ADOMD_AVAILABLE: return []
        try:
            res = AdomdRestrictionCollection()
            res.Add("CUBE_NAME", cube)
            schema = self._get_schema("MDSCHEMA_MEASURES", res)
            return [{
                "measure_name": str(r["MEASURE_NAME"]),
                "measure_unique_name": str(r["MEASURE_UNIQUE_NAME"]),
                "measure_caption": str(r["MEASURE_CAPTION"] or r["MEASURE_NAME"]),
                "aggregator": int(r["MEASURE_AGGREGATOR"] or 0)
            } for r in schema.Tables[0].Rows if r["MEASURE_IS_VISIBLE"]]
        except Exception as e: raise RuntimeError(f"Failed to get measures: {e}")

    def get_hierarchies(self, cube: str, dim: str) -> List[Dict[str, Any]]:
        if not ADOMD_AVAILABLE: return []
        try:
            res = AdomdRestrictionCollection()
            res.Add("CUBE_NAME", cube)
            res.Add("DIMENSION_UNIQUE_NAME", dim)
            schema = self._get_schema("MDSCHEMA_HIERARCHIES", res)
            
            # Filter for User-Defined Hierarchies (Origin = 1)
            # This hides automatic Attribute Hierarchies to match SSDT design
            return [{
                "hierarchy_name": str(r["HIERARCHY_NAME"]),
                "hierarchy_unique_name": str(r["HIERARCHY_UNIQUE_NAME"]),
                "hierarchy_caption": str(r["HIERARCHY_CAPTION"] or r["HIERARCHY_NAME"]),
                "cardinality": int(r["HIERARCHY_CARDINALITY"] or 0)
            } for r in schema.Tables[0].Rows if int(r["HIERARCHY_ORIGIN"]) == 1]
        except Exception as e: raise RuntimeError(f"Failed to get hierarchies: {e}")

    def get_levels(self, cube: str, hier: str) -> List[Dict[str, Any]]:
        if not ADOMD_AVAILABLE: return []
        try:
            res = AdomdRestrictionCollection()
            res.Add("CUBE_NAME", cube)
            res.Add("HIERARCHY_UNIQUE_NAME", hier)
            schema = self._get_schema("MDSCHEMA_LEVELS", res)
            levels = [{
                "level_name": str(r["LEVEL_NAME"]),
                "level_unique_name": str(r["LEVEL_UNIQUE_NAME"]),
                "level_caption": str(r["LEVEL_CAPTION"] or r["LEVEL_NAME"]),
                "level_number": int(r["LEVEL_NUMBER"]),
                "cardinality": int(r["LEVEL_CARDINALITY"] or 0)
            } for r in schema.Tables[0].Rows if str(r["LEVEL_NAME"]) != "(All)"]
            levels.sort(key=lambda x: x["level_number"])
            return levels
        except Exception as e: raise RuntimeError(f"Failed to get levels: {e}")

    def get_members(self, cube: str, level_unique_name: str) -> List[Dict[str, Any]]:
        """Get members of a specific level"""
        if not ADOMD_AVAILABLE: return []
        try:
            # We use a simple query to get members instead of schema because it's more flexible
            mdx = f"SELECT [Measures].DefaultMember ON COLUMNS, {level_unique_name}.Members ON ROWS FROM [{cube}]"
            cs = query_executor._get_cellset(mdx)
            members = []
            if cs.Axes.Count > 1:
                for p in cs.Axes[1].Positions:
                    m = p.Members[0]
                    # Skip 'All' members
                    if str(m.Caption).lower() in ["all", "(all)", "tất cả"]: continue
                    members.append({
                        "caption": str(m.Caption),
                        "unique_name": str(m.UniqueName),
                        "level_depth": int(m.LevelDepth)
                    })
            return members
        except Exception as e: raise RuntimeError(f"Failed to get members: {e}")

    def get_children(self, cube: str, member_unique_name: str) -> List[Dict[str, Any]]:
        """Get children of a specific member"""
        if not ADOMD_AVAILABLE: return []
        try:
            mdx = f"SELECT [Measures].DefaultMember ON COLUMNS, {member_unique_name}.Children ON ROWS FROM [{cube}]"
            cs = query_executor._get_cellset(mdx)
            members = []
            if cs.Axes.Count > 1:
                for p in cs.Axes[1].Positions:
                    m = p.Members[0]
                    members.append({
                        "caption": str(m.Caption),
                        "unique_name": str(m.UniqueName),
                        "level_depth": int(m.LevelDepth)
                    })
            return members
        except Exception as e: raise RuntimeError(f"Failed to get children: {e}")

    def get_cube_structure(self, cube: str) -> Dict[str, Any]:
        dims = self.get_dimensions(cube)
        meas = self.get_measures(cube)
        for d in dims:
            d["hierarchies"] = self.get_hierarchies(cube, d["dimension_unique_name"])
            for h in d["hierarchies"]:
                h["levels"] = self.get_levels(cube, h["hierarchy_unique_name"])
        return {"cube_name": cube, "dimensions": dims, "measures": meas}

metadata_service = SSASMetadataService()
