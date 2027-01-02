---
title: Flake Mechanic
emoji: 🔧
tagline: A mechanic job with customizing, hands-on repairs, working lifts, dyno, nitrous, towing and full shop management.
labels: FiveM, Qbox, QBCore, ESX
card: Mechanic job with customizing, working lifts, dyno, nitrous, towing and a shop tablet
---

## Overview

Flake Mechanic lets players run a full mechanic shop. Customers pick parts with a live preview on their own car, and mechanics take the order on a tablet and fit every part by hand.

Shops are created and edited in game. You don't need to touch coordinates or the database.

### Features

- **Customizing** — Parts, paint, color shift, wheels, stance, lights, interior and tuning kits with a live preview.
- **Work orders** — Customers pay by bank, cash or through a bill, and a mechanic fits the parts.
- **Hands-on steps** — Mechanics undo wheel nuts, change pads, spray paint and connect wires on the real car.
- **Self service** — Customers can use a bay alone while no mechanic is on duty.
- **Car lift** — A working two post lift that locks, raises and lowers the car.
- **Dyno** — Live power and torque with a graph of the run.
- **Vehicle wear** — Oil, filters, spark plugs, battery, brakes, tires and more wear out with distance.
- **Nitrous and anti-lag** — Refillable bottles, purge, engine heat and colored flames.
- **Towing** — Ramps and a winch cable load cars onto a flatbed.
- **Impound** — Mechanics impound cars with a reason and fee, and owners collect them at the desk.
- **Shop tablet** — Orders, calls, invoices, staff, parts, money, work vehicles and settings.
- **In-game setup** — An admin panel with a guide that walks you through every point.

### Requirements

| Dependency | Purpose | Required |
|---|---|---|
| Qbox, QBCore or ESX | Players, jobs and money | Yes, one of them |
| `ox_lib` | Shared functions and callbacks | Yes |
| `oxmysql` | Database | Yes |
| `flake_mechanic_props` | Models and color shift paints, included | Yes |
| OneSync | Synced vehicles and lifts | Yes |
| `ox_target` or `qb-target` | Targeting, key prompts are used without it | No |

## Installation

### Step 1 — Drop the Resources

Place `flake_mechanic` and `flake_mechanic_props` in your resources folder. Keep both folder names as they are.

### Step 2 — Add the Items

Use the file in `flake_mechanic/install` that matches your server.

| Setup | File | What to do |
|---|---|---|
| ox_inventory | `ox_inventory_items.lua` | Copy the lines between the outer `{` and `}` into `ox_inventory/data/items.lua` |
| QBCore items | `qb_items.lua` | Copy the lines between the outer `{` and `}` into `qb-core/shared/items.lua` |
| ESX items table | `esx_items.sql` | Run the file on your database |

### Step 3 — Copy the Images

Copy all images from `flake_mechanic/install/images` into the image folder of your inventory.

### Step 4 — Set Your Admins

Players with the group `god`, `admin` or `superadmin` can already open the admin panel. Add a license if you want to allow someone directly.

```lua config/server.lua
ServerConfig = {
    Webhook = '',

    Admins = {
        'license:YOUR_LICENSE',
    },
    AdminGroups = { 'god', 'admin', 'superadmin' },
}
```

You can also use the ace permission:

```cfg server.cfg
add_ace group.admin flake.mechanic allow
```

### Step 5 — Start the Resources

Add these lines below your framework, inventory and target.

```cfg server.cfg
ensure ox_lib
ensure oxmysql
ensure flake_mechanic_props
ensure flake_mechanic
```

Restart the server. The database tables are created on the first start.

### Step 6 — Create Your First Shop

1. Run `/mechanicadmin` and select **Create and guide me**.
2. Enter a name and the job of the shop. The job has to exist in your framework.
3. Follow the guide to place each point.

> [!WARNING] Props Resource
> Do not restart `flake_mechanic_props` while players are online. Removing models in use can crash their game. Restart the whole server after you update it.

### File Structure

```tree
flake_mechanic/
├── bridge/  -- Framework, inventory, target and key support
│   ├── client.lua
│   └── server.lua
├── client/
├── config/
│   ├── config.lua  -- General settings
│   ├── parts.lua  -- Items used per job and the parts shop
│   ├── prices.lua  -- Customizing and service prices
│   └── server.lua  -- Admins and webhook
├── install/
│   ├── images/  -- Item images
│   ├── esx_items.sql
│   ├── ox_inventory_items.lua
│   └── qb_items.lua
├── locales/  -- Translations
├── server/
├── shared/
├── web/
├── fxmanifest.lua
└── README.md
```

## Configuration

Restart `flake_mechanic` after you change a setting.

### Integrations

All of these are in `config/config.lua` and default to `'auto'`, which uses the supported resource that is running.

| Option | Supported values |
|---|---|
| `Config.Framework` | `qbox`, `qbcore`, `esx` |
| `Config.Inventory` | `ox_inventory`, `qb-inventory`, `tgiann-inventory`, `codem-inventory`, `origen_inventory`, `jaksam_inventory`, `one_inventory` |
| `Config.Target` | `ox_target`, `qb-target`, `none` |
| `Config.Banking` | `Renewed-Banking`, `qb-banking`, `okokBanking`, `fd_banking`, `tgg-banking`, `p_banking`, `RxBanking`, `esx_addonaccount`, `none` |
| `Config.Keys` | Listed at the top of `bridge/client.lua` |
| `Config.Clothing` | `illenium-appearance`, `fivem-appearance`, `crm-appearance`, `rcore_clothing`, `0r-clothingv2`, `skinchanger` |
| `Config.Notify` | `flake`, `ox_lib`, `okokNotify`, `brutal_notify`, `vms_notify`, `framework` |
| `Config.TextUI` | `flake`, `ox_lib`, `okokTextUI`, `brutal_textui`, `jg-textui` |

With `Config.Banking = 'none'` each shop keeps its own balance.

### General

| Option | Default | Description |
|---|---|---|
| `Config.Color` | `'#0261ff'` | Main color of the menus |
| `Config.Interface` | `'flake'` | `flake` for the included menus, `ox_lib` for ox_lib menus |
| `Config.BlipColor` | `3` | Color of the map blips |
| `Config.SpotMarker` | `true` | Floor marker on points without a prop |
| `Config.Locale` | `'en'` | `cs`, `de`, `el`, `en`, `es`, `fi`, `fr`, `hu`, `lt`, `pl`, `sk`, `sl`, `sv`, `tr` |
| `Config.Currency` | `'$'` | Currency sign |
| `Config.Units` | `'mph'` | `mph` or `kmh` |
| `Config.ToggleHud` | Empty function | Called when a fullscreen menu opens or closes, use it to hide your HUD |

### Customizing and Work

| Option | Default | Description |
|---|---|---|
| `Config.Customize.selfService` | `true` | Instant customizing while no mechanic is on duty |
| `Config.Customize.selfServiceMarkup` | `1.25` | Price multiplier for self service |
| `Config.Customize.payFrom` | `'bank'` | Default account, `bank` or `cash` |
| `Config.Customize.maxCart` | `40` | Most parts in one order |
| `Config.Customize.bayRadius` | `9.0` | How far the car may be from the bay, in meters |
| `Config.Customize.blockedModels` | `{}` | Models that can't be customized |
| `Config.Install.minigame` | `true` | Interactive steps while fitting parts |
| `Config.Install.closeup` | `true` | Steps happen on the car, `false` uses 2D panels |
| `Config.Install.slipEnds` | `false` | A failed step cancels the job |
| `Config.Install.needTools` | `true` | Requires `mechanic_tools` |
| `Config.Install.needParts` | `true` | Requires the part items |
| `Config.Install.needHoist` | `false` | Requires an engine hoist within 15 meters for engine swaps |
| `Config.Install.partsFromStash` | `true` | Also takes parts from the shop storage |
| `Config.Install.commission` | `0.20` | Share of each order paid to the mechanic |

### Lift and Dyno

| Option | Default | Description |
|---|---|---|
| `Config.Lift.speed` | `0.24` | Meters per second |
| `Config.Lift.maxHeight` | `1.8` | Highest position in meters |
| `Config.Lift.maxWidth` | `2.45` | Widest vehicle allowed |
| `Config.Lift.maxLength` | `7.0` | Longest vehicle allowed |
| `Config.Lift.publicUse` | `false` | Lets players without the job use the lift |
| `Config.Lift.blockWhenOccupied` | `true` | Blocks the lift while someone sits in the car |
| `Config.Lift.stopIfSomeoneUnder` | `true` | Stops lowering when someone is under the car |
| `Config.Dyno.runSeconds` | `9` | Length of a run |
| `Config.Dyno.publicUse` | `false` | Lets players without the job use the dyno |
| `Config.Dyno.price` | `250` | Price per run for players without the job |

### Service and Wear

`Config.Service.life` sets how many kilometers each part lasts. Set `Config.Service.enabled` to `false` to turn wear off.

```lua config/config.lua
Config.Service = {
    enabled    = true,
    warnBelow  = 25,               -- percent
    wheelsPerItem = 4,             -- wheels covered by one set of pads, tires or shocks
    life = {                       -- km
        oil = 350, filter = 500, plugs = 700, coolant = 800, battery = 1200, alternator = 1500,
        brakes = 450, tires = 400, clutch = 900, suspension = 1000,
        motor = 2500, pack = 2000,
    },
}
```

### Nitrous and Anti-lag

| Option | Default | Description |
|---|---|---|
| `Config.Nitro.maxBottles` | `2` | Most bottles on one car |
| `Config.Nitro.secondsPerBottle` | `14` | Boost time per bottle |
| `Config.Nitro.power` | `1.75` | Power multiplier while boosting |
| `Config.Nitro.maxSpeed` | `330` | No boost above this speed in km/h |
| `Config.Nitro.heatLimit` | `9` | Seconds of boost before the engine takes damage |
| `Config.Nitro.lightTrails` | `false` | Tail light trails while boosting |
| `Config.AntiLag.volume` | `1.0` | Volume of the bangs, `0.0` turns the sound off |
| `Config.AntiLag.range` | `80.0` | How far other players hear them, in meters |

Flame colors and sizes are in `Config.Flames`. If flames sit in the wrong place on an addon car, add an offset for its model:

```lua config/config.lua
exhausts = {
    sultan = { x = 0.40, y = 0.0, z = -0.05 },
},
```

### Towing, Calls and Impound

| Option | Default | Description |
|---|---|---|
| `Config.Tow.winch` | `true` | Winch cars on with a cable, `false` loads them in one step |
| `Config.Tow.cable` | `16.0` | Cable length in meters |
| `Config.Tow.seconds` | `9` | Time to winch a car onto the bed |
| `Config.Tow.trucks` | `flatbed` | Tow trucks and the position of their bed |
| `Config.Calls.cooldown` | `120` | Seconds between calls from one player |
| `Config.Calls.cdDispatch` | `true` | Also sends calls to cd_dispatch when it runs |
| `Config.Impound.enabled` | `true` | Turns the impound on or off |
| `Config.Impound.fee` | `1500` | Default fee |
| `Config.Impound.maxFee` | `15000` | Highest fee a mechanic can set |
| `Config.Impound.perDay` | `0` | Added to the fee for every day |
| `Config.Impound.unowned` | `true` | Allows impounding cars nobody owns, they are removed |

### Shop

| Option | Default | Description |
|---|---|---|
| `Config.PartsOrder.courierSeconds` | `180` | Delivery time of ordered parts |
| `Config.PartsOrder.courierFee` | `0.10` | Delivery fee as a share of the order |
| `Config.PartsOrder.pickup` | Enabled | Warehouse where mechanics collect parts themselves |
| `Config.Invoices.maxAmount` | `1000000` | Highest amount of an invoice |
| `Config.Fleet` | 5 vehicles | Work vehicles sold on the tablet |
| `Config.Placeables` | 10 props | Props mechanics can put down, `limit` sets how many |
| `Config.KeepDays` | `0` | Days to keep finished records, `0` keeps them forever |

### Prices

Prices are in `config/prices.lua`. `perLevel` is added for each upgrade level and `vehicleShare` is a share of the dealership price of the car.

```lua config/prices.lua
mods = {
    [11] = { base = 5200, perLevel = 4600, vehicleShare = 0.018 }, -- engine
    [12] = { base = 3000, perLevel = 2100, vehicleShare = 0.008 }, -- brakes
},
```

### Webhook

Set a Discord webhook in `config/server.lua` to log shop activity. This file is never sent to players.

```lua config/server.lua
Webhook = 'YOUR_DISCORD_WEBHOOK',
```

## Usage

### Shop Points

| Point | Purpose |
|---|---|
| Work bay | Where cars are customized and repaired |
| Clock in | Mechanics start and end their shift |
| Tablet | Orders, invoices, staff and money |
| Storage | Shared storage for parts |
| Parts delivery | Where ordered parts arrive |
| Lift | Raises cars for work underneath |
| Dyno | Measures power and torque |
| Vehicle garage | Takes out work vehicles |
| Work clothes | Saves and changes outfits |
| Impound desk | Owners pay and collect their cars |
| Map blip | Shows the shop on the map |

A lift needs about 5 x 7 meters of flat floor and 4 meters of height. The guide warns you when a spot doesn't fit.

### Taking an Order

1. The customer parks in a work bay and picks the parts.
2. The order is paid, or sent to the customer as a bill.
3. A mechanic on duty accepts it on the tablet.
4. The mechanic fits each part on the car and receives the commission.

### Keybinds

| Key | Action |
|---|---|
| `F6` | Mechanic menu |
| `Left Alt` | Nitrous boost |
| `H` | Nitrous purge |
| `G` | Take the latest call |

Change the defaults in `Config.Binds`. Players can set their own keys under Settings > Key Bindings > FiveM.

## Items

Which item each job uses is set in `config/parts.lua`. Prices below are the defaults of the parts shop on the tablet.

### Tools and Consumables

| Item | Label | Price | Use |
|---|---|---|---|
| `mechanic_tools` | Mechanic tools | 450 | Needed to fit parts |
| `mechanic_tablet` | Mechanic tablet | 600 | Opens the shop tablet |
| `repairkit` | Repair kit | 120 | Gets the engine and tires working again |
| `advanced_repairkit` | Advanced repair kit | 320 | Repairs the whole vehicle |
| `cleaning_kit` | Cleaning kit | 25 | Cleans the vehicle |
| `car_wax` | Car wax | 60 | Keeps the vehicle clean for 180 minutes |
| `nitrous_bottle` | Nitrous bottle | 350 | Refills a car with a nitrous kit |

### Parts for Work Orders

| Item | Label | Price | Used for |
|---|---|---|---|
| `engine_parts` | Engine parts | 220 | Engine upgrades, turbo |
| `transmission_parts` | Transmission parts | 200 | Gearbox kits, transmission upgrades |
| `brake_parts` | Brake parts | 140 | Brake kits, brake upgrades |
| `suspension_parts` | Suspension parts | 150 | Stance, suspension |
| `body_parts` | Body parts | 110 | Body parts and armor, plates, repairs |
| `interior_parts` | Interior parts | 90 | Interior, window tint |
| `lighting_parts` | Lighting parts | 80 | Xenon and neon |
| `exhaust_parts` | Exhaust parts | 120 | Exhausts |
| `paint_supplies` | Paint supplies | 75 | Paint and liveries |
| `wheel_parts` | Wheels | 160 | Rims |
| `tire_parts` | Tires | 120 | Tires and tire kits |
| `engine_kit` | Engine swap kit | 4500 | Engine swaps |
| `drivetrain_kit` | Drivetrain kit | 1600 | Drivetrain conversions |
| `rgb_controller` | RGB controller | 700 | RGB lights |
| `nitrous_kit` | Nitrous kit | 1500 | Nitrous kits |
| `antilag_kit` | Anti-lag kit | 1100 | Anti-lag |

### Service Parts

| Item | Label | Price |
|---|---|---|
| `engine_oil` | Engine oil | 35 |
| `air_filter` | Air filter | 25 |
| `spark_plugs` | Spark plugs | 30 |
| `coolant` | Coolant | 25 |
| `car_battery` | Car battery | 90 |
| `alternator` | Alternator | 130 |
| `brake_pads` | Brake pads | 70 |
| `tire_set` | Tire set | 180 |
| `clutch_kit` | Clutch kit | 160 |
| `shock_absorbers` | Shock absorbers | 150 |
| `ev_motor` | EV motor | 900 |
| `ev_battery` | EV battery pack | 1100 |

## Commands

| Command | Who | Description |
|---|---|---|
| `/mechanicadmin` | Admins | Create and manage shops |
| `/mechanictablet` | Shop staff | Open the shop tablet |
| `/mechanicmenu` | Everyone | Open the mechanic menu |
| `/callmechanic [message]` | Everyone | Request a mechanic |
| `/carlights` | Driver | Open the RGB controller of the car |
| `/mutebangs` | Everyone | Mute anti-lag sounds |

Change the names in `Config.Commands`.

## Exports

### Server

| Export | Returns | Description |
|---|---|---|
| `GetVehicleData(plate)` | table | Distance, part condition and fitted extras |
| `GetVehicleMileage(plate)` | number | Distance in kilometers |
| `GetHistory(plate)` | table | Service history, newest first |
| `AddHistory(plate, text, who, amount)` | nothing | Add a history entry |
| `SetPart(plate, part, percent)` | boolean | Set the condition of a part, 0 to 100 |
| `ChangePlate(oldPlate, newPlate)` | boolean | Move all data to a new plate |
| `IsVehicleBeingWorkedOn(plate)` | boolean | Whether a work order is active |
| `GetImpounded()` | table | All impounded vehicles |
| `GetShops()` | table | Name, job and mechanics on duty per shop |
| `GetMechanicsOnDuty()` | number | Mechanics on duty in all shops |
| `IsOnDuty(source)` | boolean | Whether the player is a mechanic on duty |
| `SetDuty(source, state)` | boolean | Clock a mechanic in or out |
| `HasAdminPermission(source)` | boolean | Whether the player can use the admin panel |

Part names for `SetPart` are the keys of `Config.Service.life`.

Call `ChangePlate` when another resource changes a plate. It returns `false` if the new plate is in use, longer than 12 characters or being worked on.

```lua server.lua
local changed = exports.flake_mechanic:ChangePlate('OLD 123', 'NEW 456')
if not changed then
    print('The plate could not be changed')
end
```

### Client

| Export | Returns | Description |
|---|---|---|
| `OpenTablet()` | nothing | Open the shop tablet |
| `IsOnDuty()` | boolean | Whether the player is on duty |
| `GetNitroLevel(vehicle)` | number | Bottles left on the vehicle |
| `GetVehicleMileage(vehicle)` | number | Distance in kilometers |

```lua client.lua
local vehicle = GetVehiclePedIsIn(PlayerPedId(), false)
local bottles = exports.flake_mechanic:GetNitroLevel(vehicle)
```

## Database

The tables are created and updated on start. The database user needs permission to create and change tables.

| Table | Content |
|---|---|
| `flake_mechanic_shops` | Shops, their points and balance |
| `flake_mechanic_orders` | Work orders |
| `flake_mechanic_invoices` | Invoices |
| `flake_mechanic_ledger` | Shop money history |
| `flake_mechanic_vehicles` | Distance, part condition and extras per plate |
| `flake_mechanic_history` | Service history per plate |
| `flake_mechanic_started` | Parts already in use on a car |
| `flake_mechanic_impound` | Impounded vehicles |
| `flake_mechanic_fleet` | Work vehicles |
| `flake_mechanic_deliveries` | Ordered parts |
| `flake_mechanic_outfits` | Work clothes |
| `flake_mechanic_duty` | Time on duty |
| `flake_mechanic_meta` | Script data |

> [!INFO] Before You Update
> Back up your database and the `config` folder, then replace both resources. Database changes are applied on the next start.

## Troubleshooting

| Issue | Fix |
|---|---|
| Console says no framework was found | Start `qbx_core`, `qb-core` or `es_extended` before `flake_mechanic` |
| Console says the database is not ready | Start `oxmysql` first and allow its user to create and change tables |
| Console says an item is missing in ox_inventory | Add the items from the `install` folder and restart the server |
| Console says a job does not exist | Create the job in your framework or change the job of the shop in `/mechanicadmin` |
| `/mechanicadmin` does not open | Add your license or group in `config/server.lua`, then restart the script |
| Console says the banking resource has no account for the job | Create an account with the name of the job in your banking resource, or set `Config.Banking` to `'none'` |
| Lifts and props are invisible | Start `flake_mechanic_props` before `flake_mechanic` and restart the server |
| Color shift paints show the wrong color | Another resource streams `vehicle_paint_ramps.ytd`, keep only one copy |
