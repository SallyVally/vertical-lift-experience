import * as THREE from 'three';

export function createCabinLayout(model, floors, wood, palette) {
  const panelMeshes=[];
  model.traverse(object=>{
    if (!object.isMesh || !/^(Panel_|Display$|Button_|LED_|Fixing|SpeakerHole)/.test(object.name)) return;
    if (/^(Button_|LED_)/.test(object.name)) object.visible = false;
    else panelMeshes.push(object);
  });
  const panel=new THREE.Group();panel.name='Responsive physical control panel';
  panel.position.set(1.62,1.51,-1.55);model.add(panel);model.updateMatrixWorld(true);
  panelMeshes.forEach(mesh=>panel.attach(mesh));
  for (const mesh of panelMeshes) {
    if (mesh.name === 'Panel_Face' || mesh.name === 'Panel_Shadow') mesh.scale.x *= 1.18;
    if (mesh.name.startsWith('Fixing')) mesh.position.x *= 1.2;
    if (mesh.name.startsWith('SpeakerHole')) mesh.position.y -= .167;
  }

  const buttonTemplate = model.getObjectByName('Button_0');
  const ledTemplate = model.getObjectByName('LED_0');
  const centers = [];
  const leds = [];
  // One texture supplies the ten engraved numbers; only the LED rings change during a trip.
  const labelCanvas = document.createElement('canvas');
  const labelWidth = .48, labelHeight = 1.1, labelTop = .40;
  const pixelsPerUnit = 800;
  labelCanvas.width = labelWidth * pixelsPerUnit;
  labelCanvas.height = labelHeight * pixelsPerUnit;
  const labelContext = labelCanvas.getContext('2d');
  labelContext.font = '600 43px Manrope';
  labelContext.textAlign = 'center';
  labelContext.textBaseline = 'middle';
  labelContext.fillStyle = palette.label;

  floors.forEach((floor, index) => {
    const x = index % 2 === 0 ? -.136 : .136;
    const y = .333 - Math.floor(index / 2) * .246;
    const button = buttonTemplate.clone();
    button.visible = true;
    button.position.set(x, y, .038);
    button.scale.setScalar(1.17);
    panel.add(button);
    centers.push(button.position.clone());

    const led = ledTemplate.clone();
    led.visible = true;
    led.material = ledTemplate.material.clone();
    led.material.emissive.set(palette.led);
    led.position.set(x, y, .043);
    led.scale.copy(button.scale);
    panel.add(led);
    leds.push(led);
    labelContext.fillText(floor.number, (x + labelWidth / 2) * pixelsPerUnit, (labelTop - y) * pixelsPerUnit);
  });
  const labelMap = new THREE.CanvasTexture(labelCanvas);
  labelMap.colorSpace = THREE.SRGBColorSpace;
  const labels = new THREE.Mesh(
    new THREE.PlaneGeometry(labelWidth, labelHeight),
    new THREE.MeshBasicMaterial({map: labelMap, transparent: true, depthWrite: false, toneMapped: false})
  );
  labels.position.set(0, labelTop - labelHeight / 2, .055);
  panel.add(labels);

  let woodPanel;
  model.traverse(object=>{if(object.isMesh&&object.name.startsWith('Rear_Wood')&&object.position.x>0)woodPanel=object;});
  const column=new THREE.Mesh(woodPanel.geometry.clone(),wood);
  // Keep the original board UVs, baked illumination and AO on the new pilaster.
  column.scale.set(1.62/.94,2.98/2.75,1);
  column.name='Mobile walnut pilaster';column.position.set(1.29,1.5,-1.59);column.visible=false;model.add(column);
  return {
    panel,centers,leds,
    setCompact(compact,width){
      const scale=compact?Math.max(1.35,520/width):1;
      panel.position.set(compact?.85:1.59,1.51,compact?-1.46:-1.55);panel.scale.setScalar(scale);
      column.visible=compact;
      model.updateMatrixWorld(true);
    },
    attachDisplay(mesh){panel.add(mesh);mesh.position.set(0,.54,.036);}
  };
}
