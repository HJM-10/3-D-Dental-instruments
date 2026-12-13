# Preparing a customizable instrument in Blender

**Deliver a packed .blend file with a live Geometry Nodes modifier.** The site builds controls from inputs exposed on that modifier. A normal mesh or an exported GLB alone cannot supply those controls.

## Start with one instrument

1. Use Blender 5.1.2 for parity with the test model. Work on a copy. Keep the instrument in the active scene and view layer.
2. Give objects and modifiers stable, descriptive names such as `InstrumentBody` and `Dimensions`. Avoid double colons in either name. Use one clear name per visible control.
3. Add a Geometry Nodes modifier. In the node editor expose values in the node group's **Interface** and connect the corresponding **Group Input** outputs to the geometry calculation. Keep the modifier live. Applying it bakes the mesh and removes its editable inputs.
4. For a simple test, connect a float input called **Length** to the Z component of a Combine XYZ node. Use 1 for X and Y. Feed the vector to Transform Geometry's Scale and connect the geometry through to Group Output. In this example Length is a scale factor. For a dimension in metres, divide the requested length by the original length before scaling.
5. Set practical minimum, default and maximum values on the group socket. Change the value in the modifier panel itself. Confirm that the mesh changes at all three settings, then restore the intended starting value.
6. Use fixed socket values for customer controls. Attribute-driven sockets are skipped. Internal node constants and values inside a nested group must be connected through to the outer modifier interface.
7. Keep the export view layer clean. The exporter selects mesh and curve objects, including hidden helpers. Move construction geometry outside that view layer. Realize instances where needed and inspect the exported result. Use portable materials, pack linked resources and avoid external scripts.
8. Save, close and reopen the file. Confirm the modifier still responds. Deliver the file, a reference image, intended control names, units, ranges, and two example settings with expected visual differences.

## What the website understands

| Blender input | Website behavior |
|---|---|
| Float, distance, factor or angle | Slider or numeric field depending on bounds |
| Integer | Whole-number input |
| Boolean | Checkbox |
| Color | Color picker with RGBA values |
| Vector | Three numeric components |
| String | Text field |
| Geometry, object, collection, material or menu references | No automatic customer control |

For metric models using one Blender unit per metre, 0.003 means 3 mm. The website's mm label multiplies the raw value by 1,000 for display. Angles in radians can be displayed in degrees. Verify scale with the admin if the scene uses a different unit scale.

## Single instrument versus kit

For a standalone instrument leave the generatable object blank. A new scene without named slots starts with one logical quote slot. Select that slot in the order panel to add a configuration. A physical socket in the model is unnecessary for a single instrument.

For a kit, use mesh or curve anchors named `Slot.001`, `Slot.002` and so on. Keep numbering contiguous. Place each origin and orientation where the instrument should sit. Include a separate named source object such as `Drill`. The admin selects it in Scene Setup and checks prefix, count, offset and scale. Test the first and last slots. The existing kit viewer is designed around one source object.

## Admin acceptance

1. Open the product and select **Open 3D customization**. Upload the .blend file as an admin. The server limit is 200 MiB.
2. Check the detected count and skipped inputs. A replacement starts with all controls hidden. Record previous settings before replacing a template.
3. Select **Show** only on controls customers should edit. Set units and usable bounds. Choose **Update Model & Save Defaults**. Wait for the rendered preview.
4. Reload. Sign in separately as an approved customer. Verify the intended controls are visible. Change one parameter and click **Preview instrument**. Compare against the reference image.
5. Select a slot, add the previewed settings, request a quote and check the PDF. Record any difference between the submitted settings and the preview.

The viewer is a visualization aid. Manufacturing dimensions and suitability require independent review. See [troubleshooting](06-quality.md) if any check fails.
