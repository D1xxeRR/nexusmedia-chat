import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import sharp from "sharp";

let mobileNetModel = null;
let cocoModel = null;

// High-level category map — used only for the single `category` field (UI grouping)
const categoryMap = {
  dog: ["retriever", "shepherd", "terrier", "spaniel", "poodle", "collie", "bulldog", "beagle", "husky", "corgi", "dingo", "chihuahua", "pug", "dalmatian", "boxer", "rottweiler", "hound", "malamute", "mastiff", "pinscher", "schnauzer", "wolfhound", "greyhound", "whippet", "samoyed", "keeshond", "chow", "shih-tzu", "pekinese", "brabancon", "papillon", "blenheim", "maltese", "afghan", "saluki", "borzoi", "deerhound", "weimaraner", "vizsla", "redbone", "bluetick", "setter", "pointer"],
  cat: ["tabby", "persian", "siamese", "egyptian cat", "tiger cat", "kitty", "kitten", "cougar", "lynx", "angora"],
  bird: ["robin", "jay", "magpie", "chickadee", "finch", "junco", "brambling", "goldfinch", "indigo", "bulbul", "starling", "crane", "flamingo", "pelican", "albatross", "hummingbird", "toucan", "hornbill", "parrot", "macaw", "cockatoo", "lorikeet", "coucal", "ostrich", "peacock", "quail", "partridge", "hen", "rooster", "eagle", "hawk", "kite", "vulture", "owl"],
  fish: ["goldfish", "shark", "ray", "tench", "barracouta", "coho", "sturgeon", "gar", "lionfish", "puffer", "anemone fish", "clownfish"],
  insect: ["butterfly", "beetle", "ladybug", "dragonfly", "bee", "ant", "grasshopper", "cockroach", "mantis", "cicada", "cricket", "fly", "moth", "monarch"],
  reptile: ["turtle", "terrapin", "lizard", "iguana", "chameleon", "gecko", "komodo", "alligator", "crocodile", "snake", "cobra", "viper", "boa", "python", "rattlesnake"],
  car: ["car", "sedan", "convertible", "limousine", "cab", "taxi", "minivan", "suv", "racer", "sports car", "beach wagon", "jeep"],
  truck: ["truck", "trailer", "pickup", "tow truck", "fire engine", "garbage truck"],
  motorcycle: ["motorcycle", "moped", "scooter"],
  bicycle: ["bicycle", "mountain bike", "bike", "unicycle", "tricycle"],
  airplane: ["airliner", "airplane", "warplane", "wing"],
  boat: ["boat", "canoe", "kayak", "catamaran", "sailboat", "yacht", "gondola", "speedboat", "liner"],
  train: ["train", "locomotive", "bullet train", "freight car"],
  nature: ["mountain", "volcano", "valley", "cliff", "seashore", "lakeside", "promontory", "sandbar", "coral reef", "geyser", "alp", "forest", "jungle", "meadow", "mushroom", "daisy", "rose", "sunflower", "tulip", "poppy", "flower", "tree"],
  water: ["ocean", "sea", "lake", "river", "waterfall", "fountain"],
  food: ["pizza", "burger", "sandwich", "taco", "burrito", "sushi", "steak", "pasta", "soup", "salad", "bread", "cake", "ice cream", "chocolate", "banana", "apple", "orange", "strawberry", "pineapple", "lemon", "pomegranate", "fig", "custard", "trifle", "carbonara", "guacamole", "pretzel", "bagel", "cheeseburger", "hotdog", "meatloaf", "potpie", "espresso", "cup"],
  person: ["person", "man", "woman", "child", "face", "head", "bride", "groom", "scuba diver", "baseball player"],
  building: ["church", "castle", "palace", "mosque", "monastery", "tower", "dome", "skyscraper", "bridge", "barn", "greenhouse", "library", "cinema", "theater", "lighthouse", "triumphal arch", "stupa", "planetarium"],
  electronics: ["laptop", "monitor", "screen", "keyboard", "mouse", "phone", "cellphone", "television", "remote", "ipod", "computer", "printer", "speaker", "camera", "projector", "modem", "router"],
  music: ["guitar", "violin", "cello", "piano", "drum", "flute", "saxophone", "trumpet", "harmonica", "accordion", "banjo", "harp", "organ", "oboe"],
  sports: ["ball", "racket", "skateboard", "snowboard", "surfboard", "ski", "puck", "glove", "bat", "helmet"],
  clothing: ["shirt", "dress", "suit", "jacket", "coat", "sweater", "jean", "trouser", "skirt", "gown", "bikini", "kimono", "poncho", "cloak", "uniform", "hat", "cap", "bonnet", "sneaker", "shoe", "boot", "sandal"],
  furniture: ["chair", "sofa", "couch", "table", "desk", "bed", "wardrobe", "bookcase", "cabinet", "dresser", "bench", "stool", "ottoman", "rocking chair", "park bench"],
};

function mapToCategory(label) {
  const lower = label.toLowerCase();
  for (const [category, keywords] of Object.entries(categoryMap)) {
    if (keywords.some((kw) => lower.includes(kw))) return category;
  }
  return null;
}

// Noise words to skip from raw ImageNet labels
const STOP_TOKENS = new Set([
  "object", "thing", "device", "item", "structure", "artifact", "instrumentality",
  "commodity", "covering", "matter", "substance", "material", "whole", "unit",
  "part", "group", "piece", "kind", "type", "container",
]);

// Split a raw ImageNet className like "tabby, tabby cat, Felis catus" into clean tokens.
function expandClassName(className) {
  if (!className) return [];
  return className
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => {
      if (s.length < 3 || s.length > 28) return false;
      if (STOP_TOKENS.has(s)) return false;
      if (/[()]/.test(s)) return false;
      if (/\d/.test(s)) return false;
      if (/^[a-z]\./.test(s)) return false; // scientific prefix like "f. catus"
      if (s.split(" ").length > 3) return false;
      return true;
    });
}

// Scene hints derived from tags when no explicit scene label exists
const SCENE_HINTS = [
  { tag: "outdoor", match: ["tree", "grass", "mountain", "sky", "forest", "beach", "sea", "ocean", "river", "lake", "field", "meadow", "hillside", "valley", "cliff"] },
  { tag: "indoor", match: ["bed", "couch", "sofa", "chair", "table", "desk", "tv", "laptop", "refrigerator", "oven", "sink", "toilet", "bookcase", "wardrobe"] },
  { tag: "street", match: ["car", "traffic light", "bus", "truck", "motorcycle", "bicycle", "stop sign", "fire hydrant", "parking meter"] },
  { tag: "kitchen", match: ["oven", "microwave", "refrigerator", "sink", "toaster", "bowl", "cup", "wine glass", "fork", "knife", "spoon"] },
  { tag: "beach", match: ["sand", "seashore", "surfboard", "umbrella", "palm"] },
  { tag: "sport", match: ["baseball bat", "tennis racket", "skateboard", "snowboard", "surfboard", "skis", "frisbee", "sports ball"] },
];

// Color naming via a small LAB-like palette in RGB space
const COLOR_PALETTE = [
  { name: "red",     rgb: [200,  40,  40] },
  { name: "crimson", rgb: [150,  20,  50] },
  { name: "orange",  rgb: [240, 140,  40] },
  { name: "yellow",  rgb: [245, 220,  60] },
  { name: "gold",    rgb: [210, 170,  50] },
  { name: "olive",   rgb: [140, 130,  50] },
  { name: "lime",    rgb: [170, 230,  50] },
  { name: "green",   rgb: [ 50, 170,  70] },
  { name: "teal",    rgb: [ 40, 160, 160] },
  { name: "cyan",    rgb: [ 50, 210, 230] },
  { name: "blue",    rgb: [ 50, 100, 220] },
  { name: "navy",    rgb: [ 20,  30, 110] },
  { name: "purple",  rgb: [140,  60, 200] },
  { name: "magenta", rgb: [220,  60, 180] },
  { name: "pink",    rgb: [240, 140, 180] },
  { name: "brown",   rgb: [110,  70,  40] },
  { name: "tan",     rgb: [200, 170, 130] },
  { name: "beige",   rgb: [225, 210, 180] },
  { name: "black",   rgb: [ 20,  20,  20] },
  { name: "white",   rgb: [240, 240, 240] },
  { name: "gray",    rgb: [130, 130, 130] },
];

function nearestColorName(r, g, b) {
  let best = null;
  let minDist = Infinity;
  for (const c of COLOR_PALETTE) {
    const dr = r - c.rgb[0];
    const dg = g - c.rgb[1];
    const db = b - c.rgb[2];
    const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; // luma-weighted
    if (d < minDist) { minDist = d; best = c.name; }
  }
  return best;
}

async function analyzeImageMeta(imagePath) {
  try {
    const stats = await sharp(imagePath).stats();
    const meta = await sharp(imagePath).metadata();

    const dom = stats.dominant || { r: 128, g: 128, b: 128 };
    const color = nearestColorName(dom.r, dom.g, dom.b);

    const rMean = stats.channels[0]?.mean ?? 128;
    const gMean = stats.channels[1]?.mean ?? 128;
    const bMean = stats.channels[2]?.mean ?? 128;
    const luma = 0.299 * rMean + 0.587 * gMean + 0.114 * bMean;

    let brightness = null;
    if (luma < 60) brightness = "dark";
    else if (luma > 190) brightness = "bright";

    // saturation estimate via channel spread
    const channelSpread = Math.max(rMean, gMean, bMean) - Math.min(rMean, gMean, bMean);
    const saturation = channelSpread < 18 ? "monochrome" : channelSpread > 80 ? "colorful" : null;

    let orientation = null;
    if (meta.width && meta.height) {
      const ratio = meta.width / meta.height;
      if (ratio > 1.25) orientation = "landscape";
      else if (ratio < 0.8) orientation = "portrait";
    }

    return { color, brightness, saturation, orientation };
  } catch {
    return { color: null, brightness: null, saturation: null, orientation: null };
  }
}

export const loadModel = async () => {
  try {
    const [coco, mnet] = await Promise.all([
      cocoSsd.load({ base: "mobilenet_v2" }),
      mobilenet.load({ version: 2, alpha: 1.0 }),
    ]);
    cocoModel = coco;
    mobileNetModel = mnet;
    console.log("COCO-SSD + MobileNet models loaded");
  } catch (error) {
    console.error("Failed to load models:", error.message);
  }
};

async function loadImageData(imagePath) {
  const { data, info } = await sharp(imagePath)
    .resize(640, 640, { fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

export const classifyImage = async (imagePath) => {
  try {
    if (!cocoModel && !mobileNetModel) {
      console.warn("Models not loaded yet, skipping classification");
      return { tags: [], category: "" };
    }

    const [img, meta] = await Promise.all([
      loadImageData(imagePath),
      analyzeImageMeta(imagePath),
    ]);
    const { data, width, height } = img;

    const tags = [];
    const seen = new Set();
    let category = "";

    const add = (raw) => {
      if (!raw) return;
      const t = raw.toLowerCase().trim();
      if (!t || seen.has(t)) return;
      seen.add(t);
      tags.push(t);
    };

    const int32Data = new Int32Array(data.length);
    for (let i = 0; i < data.length; i++) int32Data[i] = data[i];
    const tensor = tf.tensor3d(int32Data, [height, width, 3], "int32");

    // 1) COCO-SSD — all 80 object classes, up to 20 boxes
    const objectCounts = {};
    if (cocoModel) {
      const detections = await cocoModel.detect(tensor, 20, 0.25);
      for (const det of detections) {
        objectCounts[det.class] = (objectCounts[det.class] || 0) + 1;
        if (det.score > 0.3) {
          add(det.class);
          if (!category) category = mapToCategory(det.class) || det.class;
        }
      }
      // add quantity tag for crowd scenes
      if ((objectCounts.person || 0) >= 3) add("crowd");
    }

    // 2) MobileNet — keep detailed labels from top predictions
    if (mobileNetModel) {
      const predictions = await mobileNetModel.classify(tensor, 8);
      for (const pred of predictions) {
        if (pred.probability < 0.06) continue;
        const expanded = expandClassName(pred.className);
        for (const label of expanded) add(label);
        if (!category) {
          const mapped = mapToCategory(pred.className);
          if (mapped) category = mapped;
        }
      }
    }

    tensor.dispose();

    // 3) Scene hints derived from accumulated tags
    for (const hint of SCENE_HINTS) {
      if (hint.match.some((m) => seen.has(m))) add(hint.tag);
    }

    // 4) Visual meta (color / brightness / saturation / orientation)
    if (meta.color) add(meta.color);
    if (meta.brightness) add(meta.brightness);
    if (meta.saturation) add(meta.saturation);
    if (meta.orientation) add(meta.orientation);

    return { tags: tags.slice(0, 12), category: category || "" };
  } catch (error) {
    console.error("Image classification error:", error.message);
    return { tags: [], category: "" };
  }
};
