const readline = require("readline");

// --- Offer Codes Logic ---
const offers = {
  OFR001: { discount: 0.1, minDistance: 0, maxDistance: 200, minWeight: 70, maxWeight: 200 },
  OFR002: { discount: 0.07, minDistance: 50, maxDistance: 150, minWeight: 100, maxWeight: 250 },
  OFR003: { discount: 0.05, minDistance: 50, maxDistance: 250, minWeight: 10, maxWeight: 150 },
};

// --- Delivery Cost Calculation ---
function calculateCost(baseCost, weight, distance, offerCode) {
  const deliveryCost = baseCost + weight * 10 + distance * 5;
  let discount = 0;

  const offer = offers[offerCode];
  if (
    offer &&
    weight >= offer.minWeight &&
    weight <= offer.maxWeight &&
    distance >= offer.minDistance &&
    distance <= offer.maxDistance
  ) {
    discount = deliveryCost * offer.discount;
  }

  return {
    deliveryCost,
    discount,
    totalCost: deliveryCost - discount,
  };
}

// --- Vehicle Model ---
class Vehicle {
  constructor(id, speed, maxWeight) {
    this.id = id;
    this.speed = speed;
    this.maxWeight = maxWeight;
    this.availableAt = 0;
  }
}

// Select earliest available vehicle
function getNextAvailableVehicle(vehicles) {
  return vehicles.sort((a, b) => a.availableAt - b.availableAt)[0];
}

// --- Shipment Grouping (Greedy bin-packing) ---
function createShipments(packages, maxWeight) {
  const sorted = [...packages].sort((a, b) => b.weight - a.weight);
  const shipments = [];

  while (sorted.length > 0) {
    let shipment = [];
    let currentWeight = 0;

    for (let i = 0; i < sorted.length; ) {
      if (currentWeight + sorted[i].weight <= maxWeight) {
        shipment.push(sorted[i]);
        currentWeight += sorted[i].weight;
        sorted.splice(i, 1);
      } else {
        i++;
      }
    }

    shipments.push(shipment);
  }

  return shipments;
}

// --- Delivery Scheduling with Step Log ---
function calculateDeliveryTime(packages, vehicles, maxWeight) {
  const results = [];
  const shipments = createShipments(packages, maxWeight);

  console.log("\n--- Shipment Log ---");

  shipments.forEach((shipment, idx) => {
    let vehicle = getNextAvailableVehicle(vehicles);

    const maxDistance = Math.max(...shipment.map((p) => p.distance));
    let timeTaken = maxDistance / vehicle.speed;
    let deliveryTime = vehicle.availableAt + timeTaken;

    console.log(`\nSTEP ${idx + 1}`);
    console.log(
      `Vehicle ${vehicle.id} delivering [${shipment.map((p) => p.pkgId).join(", ")}]`
    );
    console.log(
      `Farthest distance: ${maxDistance} km | Time taken: ${timeTaken.toFixed(2)} hrs`
    );
    console.log(`Delivery time: ${deliveryTime.toFixed(2)} hrs`);

    for (let pkg of shipment) {
      results.push({
        ...pkg,
        deliveryTime: deliveryTime.toFixed(2),
      });
    }

    vehicle.availableAt += 2 * timeTaken;
  });

  console.log("\n--- End of Shipment Log ---\n");
  return results;
}

// --- Input Handling ---
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

let baseCost, numPackages, packages = [];
let vehiclesInfo = null;
let stage = 0;

rl.on("line", (line) => {
  if (stage === 0) {
    [baseCost, numPackages] = line.trim().split(" ").map(Number);
    stage = 1;
  } else if (stage === 1 && packages.length < numPackages) {
    const [pkgId, weight, distance, offerCode] = line.trim().split(" ");
    const { discount, totalCost } = calculateCost(baseCost, Number(weight), Number(distance), offerCode);
    packages.push({
      pkgId,
      weight: Number(weight),
      distance: Number(distance),
      offerCode,
      discount,
      totalCost,
    });
    if (packages.length === numPackages) {
      stage = 2;
    }
  } else if (stage === 2) {
    vehiclesInfo = line.trim().split(" ").map(Number);
    const [numVehicles, speed, maxWeight] = vehiclesInfo;
    const vehicles = Array.from({ length: numVehicles }, (_, i) => new Vehicle(i + 1, speed, maxWeight));

    const results = calculateDeliveryTime(packages, vehicles, maxWeight);

    // Print final results in input order
    packages.forEach((pkg) => {
      const result = results.find((r) => r.pkgId === pkg.pkgId);
      console.log(
        `${result.pkgId} ${result.discount.toFixed(2)} ${result.totalCost.toFixed(2)} ${result.deliveryTime}`
      );
    });

    rl.close();
  }
});
