from typing import Dict, Any, List
from app.ssas.connection import ssas_manager, ADOMD_AVAILABLE

class MDXQueryExecutor:
    def _parse_val(self, val):
        if val is None: return None
        try: return float(val)
        except: return str(val)

    def _get_cellset(self, mdx):
        if not ADOMD_AVAILABLE: raise RuntimeError("ADOMD.NET not available")
        try:
            conn = ssas_manager.get_connection()
            cmd = conn.CreateCommand()
            cmd.CommandText = mdx
            return cmd.ExecuteCellSet()
        except Exception as e:
            raise RuntimeError(f"Execution failed: {str(e)}")

    def execute_mdx(self, mdx: str) -> Dict[str, Any]:
        cs = self._get_cellset(mdx)
        
        # Columns (Measures/Pivot) are Axis 0
        # If Axis 0 has multiple members (CrossJoin), join their captions
        cols = []
        if cs.Axes.Count > 0:
            for p in cs.Axes[0].Positions:
                captions = [str(m.Caption) for m in p.Members]
                cols.append(" - ".join(captions))
        
        # Rows (Dimensions) are Axis 1
        has_rows = cs.Axes.Count > 1 and cs.Axes[1].Positions.Count > 0
        
        # Determine the name of the first column (the row dimension/level)
        row_dim_col = "Kích thước" 
        if has_rows:
            try:
                # Try to get the Level/Hierarchy captions for all dimensions on rows
                dim_names = []
                for m in cs.Axes[1].Positions[0].Members:
                    try:
                        name = str(m.ParentLevel.Caption)
                        if name.lower() == "hierarchy":
                            name = str(m.Hierarchy.Caption)
                        dim_names.append(name)
                    except:
                        dim_names.append(str(m.Hierarchy.Caption))
                row_dim_col = " / ".join(dim_names)
            except:
                pass

        full_columns = ([row_dim_col] if has_rows else []) + cols
        
        rows = []
        if has_rows:
            for r_idx in range(cs.Axes[1].Positions.Count):
                r_pos = cs.Axes[1].Positions[r_idx]
                
                # Join captions for nested row dimensions
                r_val = " / ".join([str(m.Caption) for m in r_pos.Members])
                
                # Filter out "All" members or "Unknown" members if they seem redundant
                # Only check the primary member for filtering
                r_val_primary = str(r_pos.Members[0].Caption).lower() if r_pos.Members.Count > 0 else ""
                if r_val_primary in ["unknown", "all", "(all)", "tất cả"]:
                    has_data = False
                    for c_idx in range(len(cols)):
                        val = cs.Cells[c_idx, r_idx].Value
                        if val is not None and str(val).strip() != "" and val != 0:
                            has_data = True
                            break
                    if not has_data: continue
                
                # Create row object
                row = {row_dim_col: r_val}
                for c_idx, col in enumerate(cols):
                    row[col] = self._parse_val(cs.Cells[c_idx, r_idx].Value)
                rows.append(row)
                
        return {"columns": full_columns, "rows": rows, "row_count": len(rows)}
    
    def execute_mdx_with_cellset(self, mdx: str) -> Dict[str, Any]:
        cs = self._get_cellset(mdx)
        cols = [str(p.Members[0].Caption) for p in cs.Axes[0].Positions] if cs.Axes.Count > 0 else []
        r_heads = [str(p.Members[0].Caption) for p in cs.Axes[1].Positions] if cs.Axes.Count > 1 else []
        data = [[self._parse_val(cs.Cells[c_idx, r_idx].Value) for c_idx in range(len(cols))] for r_idx in range(len(r_heads))]
        return {"column_headers": cols, "row_headers": r_heads, "data": data, "row_count": len(r_heads), "column_count": len(cols)}
    
    def validate_mdx(self, mdx: str) -> bool:
        try:
            self.execute_mdx(mdx)
            return True
        except: return False

query_executor = MDXQueryExecutor()
