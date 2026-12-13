import bpy
import json
import sys
import argparse

def generate_model(config_path, output_path):
    with open(config_path, encoding="utf-8") as f:
        parameters = json.load(f)["parameters"]
    for full_key, value in parameters.items():
        obj_name, mod_name, key = full_key.split("::")
        modifier = bpy.context.view_layer.objects[obj_name].modifiers[mod_name]
        group = modifier.node_group
        sockets = (item for item in group.interface.items_tree
                   if item.item_type == "SOCKET" and item.in_out == "INPUT") if hasattr(group, "interface") else group.inputs
        socket = next(item for item in sockets if item.identifier == key)
        if isinstance(socket.default_value, float):
            value = float(value)
        if isinstance(value, list):
            value = [float(component) for component in value]
        if hasattr(modifier, "properties") and hasattr(modifier.properties, "inputs"):
            modifier.properties.inputs[key]["value"] = value
        elif isinstance(value, list):
            modifier[key][:] = value
        else:
            modifier[key] = value

    # Update the scene's dependency graph to ensure geometry nodes are evaluated
    for obj in bpy.context.view_layer.objects:
        obj.update_tag()
    bpy.context.view_layer.update()
    
    # Deselect all objects
    bpy.ops.object.select_all(action='DESELECT')
    
    # Force unhide and select all meshes and curves to export the entire scene geometry
    has_target = False
    for obj in bpy.context.view_layer.objects:
        if obj.type in ('MESH', 'CURVE'):
            # Clear any hidden flags that might prevent export in background/headless mode
            obj.hide_viewport = False
            obj.hide_render = False
            try:
                obj.hide_set(False)
            except Exception:
                pass
                
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            has_target = True
            
    if not has_target:
        print("Error: No meshes or curves found in the scene to export.")
        sys.exit(1)
    
    # Export as GLB
    # Export all selected meshes
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True, # Apply modifiers
        export_materials='EXPORT',
        export_normals=True,
        export_draco_mesh_compression_enable=False
    )
    
    print(f"Successfully generated model at {output_path}")

if __name__ == "__main__":
    try:
        argv = sys.argv
        if "--" not in argv:
            print("Error: expected '--' to separate blender args from script args.")
            sys.exit(1)
            
        script_args = argv[argv.index("--") + 1:]
        
        parser = argparse.ArgumentParser(description="Generate GLB from Geometry Nodes")
        parser.add_argument("--config", required=True, help="Path to input JSON configuration")
        parser.add_argument("--output", required=True, help="Path to output GLB file")
        args = parser.parse_args(script_args)
        
        generate_model(args.config, args.output)
    except Exception as e:
        print(f"Unhandled exception during generation: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
