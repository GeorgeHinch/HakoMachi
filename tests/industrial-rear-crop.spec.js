const { expect, test } = require('@playwright/test');
const path = require('node:path');

test('JR rear crop imports and generates only the retained shell and front eave', async ({ page }) => {
  await page.goto('/building-generator.html', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.HakoMachiBuildingGeneratorRuntime && document.documentElement.dataset.buildingGeneratorRuntimeInitialized === '1');
  await page.locator('#importConfigFile').setInputFiles(path.resolve(__dirname, '../examples/JR_Freight_Track_Maintenance_Stores_v3_Cropped.hako'));
  await expect(page.locator('#depth')).toHaveValue('80');
  await expect(page.locator('#industrialDepthStatus')).toContainText('40.19 / 44.45 mm');
  await expect(page.locator('#industrialDepthStatus')).toContainText('retained 36 of 80 mm');
  const actual = await page.evaluate(async () => {
    const runtime = window.HakoMachiBuildingGeneratorRuntime;
    const cfg = runtime.CONFIG;
    const generation = runtime.generateBuilding(cfg);
    const detail = await import('/js/building-generator/data/industrial-details.js?v=hm-assets-20260814-01');
    const parts = generation.parts;
    const roof = parts.find(p => p.id === 'roof');
    const floor = parts.find(p => p.id === 'floor');
    const back = parts.find(p => p.id === 'back_wall');
    const saved = runtime.serializableCurrentConfig(cfg);
    const assembly = runtime.createAssemblyPlan({ config:saved, generation });
    return {
      depth: saved.depth, roofStyle: saved.roofStyle, cuts:saved.layoutCuts.length,
      privateCrop: Object.hasOwn(saved,'_industrialRearCrop'),
      retained:generation.rearCrop, roofDepth:roof?.bboxH,
      floorDepth:floor?.bboxH, backName:back?.name, backHoles:back?.rects.length,
      noRearFacade: !parts.some(p => p.id === 'cladding_back' || p.id === 'fascia_trim_straight_back'),
      noSecondSlope: !parts.some(p => p.id.startsWith('roof_slope') || p.id === 'roof_gabled_cladding'),
      oversized:parts.filter(p=>p.bboxW>290.1||p.bboxH>290.1).length,
      eaves:detail.industrialDrainage(cfg).eaves,
      prints:detail.industrialPrintParts(cfg).reduce((sum,p)=>sum+p.count,0),
      assemblyDepth:assembly.source.dimensionsMm.depth,
    };
  });
  expect(actual.depth).toBe(80);
  expect(actual.roofStyle).toBe('gabled');
  expect(actual.cuts).toBe(1);
  expect(actual.privateCrop).toBe(false);
  expect(actual.retained.depth).toBe(36);
  expect(actual.retained.rise).toBe(4.5);
  expect(actual.roofDepth).toBeCloseTo(Math.hypot(36,4.5)*37/36,5);
  expect(actual.floorDepth).toBe(36);
  expect(actual.backName).toContain('crop closure');
  expect(actual.backHoles).toBe(0);
  expect(actual.noRearFacade).toBe(true);
  expect(actual.noSecondSlope).toBe(true);
  expect(actual.oversized).toBe(0);
  expect(actual.eaves).toEqual(['front']);
  expect(actual.prints).toBe(15);
  expect(actual.assemblyDepth).toBe(36);
});
