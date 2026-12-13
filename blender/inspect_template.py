import bpy
import json
import sys
import argparse

def get_type_string(socket_type):
    mapping = {
        'VALUE': 'float',
        'NodeSocketFloat': 'float',
        'NodeSocketFloatAngle': 'float',
        'NodeSocketFloatFactor': 'float',
        'NodeSocketFloatTime': 'float',
        'NodeSocketFloatDistance': 'float',
        'INT': 'integer',
        'NodeSocketInt': 'integer',
        'BOOLEAN': 'boolean',
        'NodeSocketBool': 'boolean',
        'RGBA': 'color',
        'NodeSocketColor': 'color',
        'VECTOR': 'vector',
        'NodeSocketVector': 'vector',
        'NodeSocketVectorXYZ': 'vector',
        'NodeSocketVectorTranslation': 'vector',
        'NodeSocketVectorEuler': 'vector',
        'STRING': 'string',
        'NodeSocketString': 'string'
    }
    return mapping.get(socket_type, None)

def inspect_template(output_path):
    inputs, skipped = [], []
    objects = list(bpy.context.view_layer.objects)
    for obj in objects:
        for modifier in obj.modifiers:
            if modifier.type != "NODES" or not modifier.node_group:
                continue
            group = modifier.node_group
            sockets = (item for item in group.interface.items_tree
                       if item.item_type == "SOCKET" and item.in_out == "INPUT") if hasattr(group, "interface") else group.inputs
            for socket in sockets:
                kind = getattr(socket, "socket_type", None) or socket.type
                mapped = get_type_string(kind)
                key = socket.identifier
                if not mapped:
                    if kind not in ("NodeSocketGeometry", "GEOMETRY"):
                        skipped.append(f"{obj.name} / {socket.name} ({kind})")
                    continue
                if "::" in obj.name or "::" in modifier.name:
                    raise ValueError("Remove double colons from object and modifier names")
                if modifier.get(key + "_use_attribute", False):
                    skipped.append(f"{obj.name} / {socket.name} (attribute)")
                    continue
                if hasattr(modifier, "properties") and hasattr(modifier.properties, "inputs"):
                    value = modifier.properties.inputs[key]["value"]
                else:
                    value = modifier.get(key, socket.default_value)
                if mapped in ("color", "vector"):
                    value = list(value)
                entry = dict(id=f"{obj.name}::{modifier.name}::{key}", name=socket.name,
                             type=mapped, default=value, object=obj.name,
                             modifier=modifier.name, hidden=True)
                if mapped in ("float", "integer"):
                    entry.update(minimum=socket.min_value, maximum=socket.max_value)
                inputs.append(entry)
    schema = {"inputs": inputs, "objects": [obj.name for obj in objects], "skipped": skipped,
              "slotCount": sum(obj.name.startswith("Slot.") for obj in objects) or 1}
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(schema, f, allow_nan=False)


if __name__ == "__main__":
    argv = sys.argv
    if "--" not in argv:
        print("Error: expected '--' to separate blender args from script args.")
        sys.exit(1)
        
    script_args = argv[argv.index("--") + 1:]
    
    parser = argparse.ArgumentParser(description="Extract Geometry Nodes Schema")
    parser.add_argument("--output", required=True, help="Path to output JSON schema")
    args = parser.parse_args(script_args)
    
    inspect_template(args.output)
