from typing import List, Optional
from dataclasses import dataclass

@dataclass
class MDXFilter:
    dimension: str
    hierarchy: str
    member: str

class MDXBuilder:
    def _wrap(self, s: str) -> str:
        if not s: return ""
        s = s.strip()
        if s.startswith("[") and s.endswith("]"):
            return s
        return f"[{s}]"

    def _fmt_measures(self, measures: List[str]) -> str:
        return ", ".join([f"[Measures].{self._wrap(m)}" for m in measures])
    
    def _fmt_member(self, dim: str, hier: str, member: str) -> str:
        if member.startswith("[") and "." in member:
            return member
        return f"{self._wrap(dim)}.{self._wrap(hier)}.{self._wrap(member)}"

    def build_basic_query(self, cube_name: str, measures: List[str], dimension: str, hierarchy: str, level: Optional[str] = None) -> str:
        m_str = self._fmt_measures(measures)
        d_str = f"{self._wrap(dimension)}.{self._wrap(hierarchy)}.{self._wrap(level)}.Members" if level else f"{self._wrap(dimension)}.{self._wrap(hierarchy)}.Members"
        return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{d_str}}} ON ROWS FROM [{cube_name}]"
    
    def build_rollup_query(self, cube_name: str, measures: List[str], dimension: str, hierarchy: str, to_level: str) -> str:
        m_str = self._fmt_measures(measures)
        return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{self._wrap(dimension)}.{self._wrap(hierarchy)}.{self._wrap(to_level)}.Members}} ON ROWS FROM [{cube_name}]"
    
    def build_drilldown_query(self, cube_name: str, measures: List[str], dimension: str, hierarchy: str, parent_member: str) -> str:
        m_str = self._fmt_measures(measures)
        return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{self._wrap(dimension)}.{self._wrap(hierarchy)}.{self._wrap(parent_member)}.Children}} ON ROWS FROM [{cube_name}]"
    
    def build_slice_query(self, cube_name: str, measures: List[str], row_dimension: str, row_hierarchy: str, slice_dimension: str, slice_hierarchy: str, slice_member: str, row_level: Optional[str] = None, slice_level: Optional[str] = None) -> str:
        m_str = self._fmt_measures(measures)
        
        row_set_path = f"{self._wrap(row_dimension)}.{self._wrap(row_hierarchy)}"
        if row_level:
            row_set_path += f".{self._wrap(row_level)}"

        # If slice_member already looks like a full unique name (e.g. [Dim].[Hier].&[Key]), use it directly
        if slice_member.startswith("[") and "." in slice_member:
            target_slice = slice_member
        else:
            slice_set_path = f"{self._wrap(slice_dimension)}."
            if slice_level:
                slice_set_path += f"{self._wrap(slice_level)}."
            else:
                slice_set_path += f"{self._wrap(slice_hierarchy)}."
            target_slice = f"{slice_set_path}{self._wrap(slice_member)}"
        
        if row_dimension == slice_dimension and row_hierarchy == slice_hierarchy and not slice_level:
            return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{target_slice}}} ON ROWS FROM [{cube_name}]"
        
        return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{row_set_path}.Members}} ON ROWS FROM [{cube_name}] WHERE ({target_slice})"
    
    def build_dice_query(self, cube_name: str, measures: List[str], row_dimension: str, row_hierarchy: str, filters: List[MDXFilter], row_level: Optional[str] = None) -> str:
        m_str = self._fmt_measures(measures)
        row_filters = [f for f in filters if f.dimension == row_dimension and f.hierarchy == row_hierarchy]
        other_filters = [f for f in filters if not (f.dimension == row_dimension and f.hierarchy == row_hierarchy)]
        
        row_set_path = f"{self._wrap(row_dimension)}.{self._wrap(row_hierarchy)}"
        if row_level:
            row_set_path += f".{self._wrap(row_level)}"
            
        row_set = f"{{{row_set_path}.Members}}"
        if row_filters:
            row_set = "{" + ", ".join([self._fmt_member(f.dimension, f.hierarchy, f.member) for f in row_filters]) + "}"
        
        where_clause = ""
        if other_filters:
            where_clause = " WHERE (" + " * ".join([f"{{{self._fmt_member(f.dimension, f.hierarchy, f.member)}}}" for f in other_filters]) + ")"
        return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {row_set} ON ROWS FROM [{cube_name}]{where_clause}"
    
    def build_pivot_query(self, cube_name: str, measures: List[str], row_dimension: str, row_hierarchy: str, column_dimension: str, column_hierarchy: str, row_level: Optional[str] = None, column_level: Optional[str] = None) -> str:
        m_str = self._fmt_measures(measures)
        
        row_set_path = f"{self._wrap(row_dimension)}.{self._wrap(row_hierarchy)}"
        if row_level: row_set_path += f".{self._wrap(row_level)}"
        
        col_set_path = f"{self._wrap(column_dimension)}.{self._wrap(column_hierarchy)}"
        if column_level: col_set_path += f".{self._wrap(column_level)}"

        if row_dimension == column_dimension and row_hierarchy == column_hierarchy:
            return f"SELECT NON EMPTY {{{m_str}}} ON COLUMNS, NON EMPTY {{{row_set_path}.Members}} ON ROWS FROM [{cube_name}]"
            
        return f"SELECT NON EMPTY {{CROSSJOIN({{{m_str}}}, {{{col_set_path}.Members}})}} ON COLUMNS, NON EMPTY {{{row_set_path}.Members}} ON ROWS FROM [{cube_name}]"

mdx_builder = MDXBuilder()
