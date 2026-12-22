---
title: Advanced Weed Plug & Breakdown System
emoji: 📦
tagline: Buy weed wholesale from a plug through LB Phone meet-ups, then weigh, package and seal it at a digital scale, with reputation, stock and smell.
labels: FiveM
card: Buy weed wholesale from a plug through LB Phone meet-ups, then weigh, package and seal it at a digital scale, with reputation, stock and sme
---

## Overview

Buy weed wholesale from a plug through LB Phone meet-ups, then weigh, package and seal it at a digital scale, with reputation, stock and smell.

The Advanced Weed Plug & Breakdown System covers the wholesale side of the weed trade. Players text a supplier, Big Rome, on LB Phone to set up a meet. They inspect the bags in his trunk and pay him bill by bill. Back at a digital scale, they break the pounds down into bags, jars, vacuum-sealed bricks and branded mylar pouches.

> [!INFO]
> **Resource:** `ms_weedbreakdown` · **Documented version:** 1.0.0 · [View in store](https://www.mythic-scripts.com/package/7755168)

### Features

### The plug

* **Phone orders:** players text Big Rome on LB Phone. He replies with a menu of the strains they can buy, takes orders such as "2 og and a gelato", and remembers "the usual".
* **Meet-ups:** he sends a meet location with a map pin, then arrives by car and opens his trunk.
* **Trunk deals:** an interface for choosing bags, inspecting them up close, and counting out cash.
* **Fakes:** at lower trust levels, a bag can hold a cheaper strain than ordered. Players inspect smell, look and feel to catch the swap and call him out.
* **Reputation:** five tiers, from Stranger to Family. Higher tiers unlock better strains, larger orders, discounts and closer meet spots.
* **Limited stock:** 19 strains, each with its own stock that is restocked by scheduled shipments. Prices rise as stock runs low.

### Breakdown

* **Digital scale:** players place a scale and weigh out portions by hand (handfuls, buds and pinches), with a weigh boat and tare.
* **Calibration:** an uncalibrated scale reads slightly off until it is calibrated with a 100 g test weight.
* **Packaging:** small, medium and large bags, glass jars, vacuum-sealed bags and 13 printed mylar designs in two sizes.
* **Sealing:** each container type has its own hands-on sealing step. A poor seal lets more smell through.
* **Item metadata:** each package stores its exact weight, strain, packaging, package ID and date.

### Smell and police

* **Smell:** carried weed gives off a smell based on weight, packaging, seal quality and strain. Vacuum seals and mylar bags carry the least.
* **Police detection:** on-duty police nearby get an anonymous notice when they catch a smell, and can sniff players and vehicles.
* **Police rules:** set how many police must be online to buy or package, and which jobs cannot deal.

### Supply shop

* **Shop:** a supply shop sells scales, calibration weights, a vacuum sealer and all packaging.

### Compatibility

| Framework  | Status        |
| ---------- | ------------- |
| ESX Legacy | Supported     |
| QBCore     | Supported     |
| Qbox       | Untested      |
| Standalone | Not supported |

Qbox is detected and handled through its QBCore compatibility layer, but it has not been verified on Qbox.

| Inventory     | Status        |
| ------------- | ------------- |
| ox\_inventory | Required      |
| qb-inventory  | Not supported |

> [!WARNING]
> **QBCore servers:** ox\_inventory removed its QBCore support in v2.42.0. On QBCore, this resource needs ox\_inventory v2.41.0 or earlier.

### Dependencies

| Resource                               | Required        | Purpose                                                                  |
| -------------------------------------- | --------------- | ------------------------------------------------------------------------ |
| `ox_lib`                               | Yes             | Menus, notifications, progress bars, callbacks                           |
| `ox_inventory`                         | Yes             | Items, metadata, the supply shop, payment                                |
| `oxmysql`                              | Yes             | Saves scales, stock and reputation                                       |
| `es_extended`, `qb-core` or `qbx_core` | Yes             | Framework                                                                |
| `lb-phone`                             | Yes, by default | Texting the plug. Not needed in spot mode (`Config.Plug.mode = 'spot'`). |
| `ox_target`                            | Optional        | Interaction targets. Without it, \[E] prompts are used.                  |
| `object_gizmo`                         | Optional        | Positioning a placed scale                                               |

Download links for common dependencies are on [General Requirements](https://mythic-scripts.gitbook.io/mythic-scripts-documentation/introduction/general-requirements.md).

## Installation

Install the Weed Plug & Breakdown System, its items and images on your FiveM server.

> [!INFO]
> New to installing resources? Read the [Installation Guide](https://mythic-scripts.gitbook.io/mythic-scripts-documentation/introduction/installation-guide.md) first.

### Before you begin

* ESX Legacy, QBCore or Qbox is installed and working.
* `ox_lib`, `ox_inventory` and `oxmysql` are installed.
* `lb-phone` is installed, unless you plan to use spot mode (see [Configuration](#configuration)).
* OneSync is on. The server checks player and vehicle positions during deals and smell checks.
* Optional: `ox_target` for interaction targets, and `object_gizmo` for positioning scales.

### Install the resource

### Download the resource

Download `ms_weedbreakdown` from the Cfx.re Portal. See [Getting Started](https://mythic-scripts.gitbook.io/mythic-scripts-documentation/introduction/getting-started.md#downloading-your-resources).

### Add it to your resources folder

Extract the archive and place the `ms_weedbreakdown` folder in your server's `resources` directory. Do not rename the folder.

### Add the items

Open `ms_weedbreakdown/install/ITEMS/ADD TO ITEMS.LUA.txt` and paste its contents into `ox_inventory/data/items.lua`, inside the `return { }` table. The full list is on [Inventory Items](#inventory-items).

### Copy the images

Copy every file from `ms_weedbreakdown/install/IMAGES/` into `ox_inventory/web/images/`.

Copy all 32 images, including the `weed_bag_small`, `weed_bag_medium`, `weed_bag_large` and `mylar_*` images. They have no item of their own, but packages use them as their icons.

### Review the configuration

Open `ms_weedbreakdown/config.lua` and check at least:

* `Config.Plug.meet.spots`: the meet locations. Only one spot ships active, and each spot holds one meet at a time, so add several. See [Meet spots](#configuration).
* `Config.Plug.phone.number`: Big Rome's phone number.
* `Config.Plug.access`: whether everyone can text him, or only listed players.
* `Config.AdminGroups` (ESX) or `Config.QBAdminPerms` (QBCore): who can use the staff commands.
* `Config.Account`: the ox\_inventory money item used to pay him (`'money'` by default).

### Start the resource

Add `ms_weedbreakdown` to `server.cfg` after its dependencies:

```cfg server.cfg
ensure oxmysql
ensure ox_lib
ensure es_extended   # or qb-core / qbx_core
ensure ox_inventory
ensure ox_target     # optional
ensure lb-phone
ensure ms_weedbreakdown
```

The database tables are created automatically on the first start. See [Database](#database).

### Verify the installation

1. The server console shows `[ms_weedbreakdown] framework: ESX` or `[ms_weedbreakdown] framework: QBCore`.
2. No `missing ox_inventory item` lines appear in the server console.
3. In game, text Big Rome's number (`4205550420` by default) the word `menu`. He replies with the strains and prices.
4. Use a `digital_scale` item. A scale is placed in front of you and opens its menu.

## Configuration

Configuration reference for the Weed Plug & Breakdown System.

All options are in `ms_weedbreakdown/config.lua`. Configuration changes take effect after you restart the resource or the server.

> [!INFO]
> If your copy is protected by FiveM Asset Escrow, these files stay editable: `config.lua`, `server/bridge.lua`.

Weights are in grams throughout. A pound is 448 g (`Config.PoundGrams`).

### General

| Option                    | Default                                 | Description                                                                                                                |
| ------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Config.Debug`            | `false`                                 | Extra console output and visible target zones                                                                              |
| `Config.Framework`        | `'auto'`                                | `'auto'`, `'esx'`, `'qb'` or `'qbx'`. Auto detects `es_extended`, then `qbx_core` or `qb-core`.                            |
| `Config.AdminGroups`      | `{ 'lead', 'management', 'developer' }` | ESX groups allowed to use staff commands                                                                                   |
| `Config.QBAdminPerms`     | `{ 'admin', 'god' }`                    | QBCore and Qbox permissions allowed to use staff commands                                                                  |
| `Config.Account`          | `'money'`                               | ox\_inventory item used to pay the plug. `'black_money'` shows as "Dirty Cash" in the deal screen.                         |
| `Config.Currency`         | `'$'`                                   | Currency symbol in texts and the interface                                                                                 |
| `Config.DateFormat`       | `'%d/%m/%Y'`                            | Format of the "Packaged" date on packages                                                                                  |
| `Config.Interaction.mode` | `'target'`                              | `'target'` uses ox\_target. `'textui'` uses \[E] prompts. Without ox\_target running, \[E] prompts are used automatically. |
| `Config.Keys.interact`    | `38`                                    | Control used for \[E] prompts (38 is E)                                                                                    |

### Police

| Option                                | Default                   | Description                                                    |
| ------------------------------------- | ------------------------- | -------------------------------------------------------------- |
| `Config.Police.jobs`                  | `{ 'police', 'sheriff' }` | Jobs counted as police: online counts, smell notices, sniffing |
| `Config.Police.minOnline.purchase`    | `0`                       | Police that must be online to buy from the plug                |
| `Config.Police.minOnline.breakdown`   | `0`                       | Police that must be online to weigh and package                |
| `Config.Police.blockedJobs.purchase`  | `{ 'police', 'sheriff' }` | Jobs that cannot buy. Big Rome replies "Who is this?".         |
| `Config.Police.blockedJobs.breakdown` | `{}`                      | Jobs that cannot use scales                                    |

On QBCore and Qbox, only on-duty police are counted.

### Plug mode

| Option                                   | Default                                                                                   | Description                                                                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Config.Plug.enabled`                    | `true`                                                                                    | Turns the plug on or off                                                                                                                                     |
| `Config.Plug.mode`                       | `'phone'`                                                                                 | `'phone'`: players text him on LB Phone and meet his car. `'spot'`: he stands at a fixed location and sells at the day's price, without reputation or fakes. |
| `Config.Plug.cooldown`                   | `300`                                                                                     | Seconds between purchases per character                                                                                                                      |
| `Config.Plug.maxPerPurchase`             | `5`                                                                                       | Pounds per purchase in spot mode, and when reputation is off                                                                                                 |
| `Config.Plug.ped.name` / `title` / `bio` | `'Big Rome'` / `'Wholesale Connect'` / `'Cash only. No names, no questions, no refunds.'` | Shown in the interface, texts and notifications                                                                                                              |
| `Config.Plug.ped.avatar`                 | `nil`                                                                                     | Avatar image: a file in `html/plug/` or an `https://` URL. Without one, initials are shown.                                                                  |
| `Config.Plug.ped.model`                  | `'g_m_y_famdnf_01'`                                                                       | His ped model                                                                                                                                                |

### Access

By default, every player can text Big Rome. To limit him to listed players, turn the access list on:

```lua config.lua
access = {
    enabled     = true,
    identifiers = {
        'license:xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
        'discord:000000000000000000',
    }
},
```

Identifiers can be `license:`, `discord:`, `steam:` or `fivem:` identifiers, an ESX character identifier or a QBCore citizen ID. Players who are not listed get the reply "Wrong number." while `Config.Plug.phone.replyToStrangers` is `true`.

### Phone

| Option                               | Default                                                       | Description                                                    |
| ------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------- |
| `Config.Plug.phone.number`           | `'4205550420'`                                                | Big Rome's phone number, digits only                           |
| `Config.Plug.phone.addContact`       | `true`                                                        | Adds him to the contacts of players with access                |
| `Config.Plug.phone.contact`          | `{ firstname = 'Big', lastname = 'Rome' }`                    | His contact card                                               |
| `Config.Plug.phone.replyToStrangers` | `true`                                                        | Replies "Wrong number." to players without access              |
| `Config.Plug.phone.replyDelay`       | `{ 3, 7 }`                                                    | Seconds before he replies (a number, or a minimum and maximum) |
| `Config.Plug.phone.cancelWords`      | `'cancel'`, `'nvm'`, `'never mind'`, `'nevermind'`, `'abort'` | Words that call off a meet                                     |

### Meet-ups

| Option                             | Default                                                  | Description                                                                  |
| ---------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `Config.Plug.meet.timeout`         | `10`                                                     | Minutes he waits at the meet                                                 |
| `Config.Plug.meet.pickFromNearest` | `3`                                                      | For tiers with `spots = 'any'`, he picks one of this many nearest free spots |
| `Config.Plug.meet.dealDistance`    | `10.0`                                                   | How close the buyer must be to inspect and buy                               |
| `Config.Plug.meet.shareRadius`     | `80.0`                                                   | Other players within this distance see the deal take place                   |
| `Config.Plug.meet.waypoint`        | `true`                                                   | Sets a GPS waypoint to the meet                                              |
| `Config.Plug.meet.blip`            | `{ sprite = 140, color = 2, scale = 0.9, route = true }` | Meet blip. `false` hides it.                                                 |
| `Config.Plug.meet.spotCommand`     | `'plugspot'`                                             | Command that copies your position as a spot line. `false` turns it off.      |
| `Config.Plug.meet.vehicle`         | `granger`, plate `BIGROME`                               | His car                                                                      |

### Meet spots

`Config.Plug.meet.spots` lists the parking spots he chooses from. Only one spot ships active, and **each spot holds one meet at a time**: while it is in use, other players get "I'm tied up right now". Add several spots around the map.

Sit in a car where you want him to park and use `/plugspot`. The spot line is copied to your clipboard and printed in the `F8` console.

```lua config.lua
spots = {
    { label = 'Pink Cage Motel',    coords = vec4(326.27, -205.03, 54.09, 160.0) },
    { label = 'Vespucci Beach Lot', coords = vec4(-1183.11, -1508.17, 4.38, 305.0) },
    { label = 'Grove Street',       coords = vec4(-61.03, -1838.04, 26.58, 140.0) },
}
```

Separate the entries with commas. The examples shipped in the config are commented out; check their positions in game before you use them.

### Opening hours

| Option                          | Default    | Description                                                         |
| ------------------------------- | ---------- | ------------------------------------------------------------------- |
| `Config.Plug.hours.enabled`     | `false`    | Limits when he answers and sells                                    |
| `Config.Plug.hours.clock`       | `'game'`   | `'game'` uses the in-game clock, `'server'` uses the server's clock |
| `Config.Plug.hours.from` / `to` | `18` / `4` | Opening hours. The range can wrap past midnight.                    |

### Spot mode

These options apply only when `Config.Plug.mode = 'spot'`.

| Option                            | Default      | Description                                                                                   |
| --------------------------------- | ------------ | --------------------------------------------------------------------------------------------- |
| `Config.Plug.locations`           | Sandy Shores | Where he stands. Each location can override his name, title, bio, avatar, model and scenario. |
| `Config.Plug.rotation.enabled`    | `false`      | Moves him between locations                                                                   |
| `Config.Plug.rotation.stay`       | `{ 30, 60 }` | Minutes he stays at a location                                                                |
| `Config.Plug.rotation.travelTime` | `5`          | Minutes he is gone between locations                                                          |
| `Config.Plug.rotation.command`    | `'plugmove'` | Staff command to move him now                                                                 |

### Strains

`Config.Strains` lists 19 strains. Each entry has:

| Field                                                  | Description                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| `key`                                                  | Stored in item metadata. Do not rename it once the server is live. |
| `label`, `tier`, `type`, `thc`, `color`, `description` | Shown in the menu and interface                                    |
| `price`                                                | Price per pound                                                    |
| `stock`                                                | Most pounds held at once. `nil` means unlimited.                   |
| `shipment`                                             | Pounds added per shipment, as a minimum and maximum                |
| `rep`                                                  | Reputation tier needed to buy it (1 = Stranger, 5 = Family)        |
| `quality`                                              | 0 to 100. Affects inspection and how strong it smells.             |
| `aliases`                                              | Words players can use in texts, such as `'og'` for OG Kush         |
| `notes`                                                | Smell, look and feel descriptions shown on inspection              |
| `image`                                                | Optional photo: a file in `html/strains/` or a URL                 |

Default strains

| Strain              | Tier      | Price per pound | Stock | Reputation tier |
| ------------------- | --------- | --------------- | ----- | --------------- |
| Reggie              | Mids      | 1200            | 40    | 1               |
| Northern Lights     | Classic   | 1900            | 25    | 1               |
| White Widow         | Classic   | 2000            | 25    | 1               |
| Blue Dream          | Premium   | 2200            | 25    | 1               |
| Sour Diesel         | Premium   | 2300            | 22    | 1               |
| OG Kush             | Premium   | 2400            | 25    | 1               |
| Jack Herer          | Premium   | 2300            | 20    | 2               |
| Pineapple Express   | Premium   | 2300            | 20    | 2               |
| Granddaddy Purple   | Premium   | 2500            | 18    | 2               |
| Girl Scout Cookies  | Exotic    | 2600            | 18    | 2               |
| Gorilla Glue #4     | Exotic    | 2700            | 18    | 2               |
| Gelato 41           | Exotic    | 2800            | 20    | 2               |
| Purple Punch        | Exotic    | 2800            | 15    | 3               |
| Zkittlez            | Exotic    | 2900            | 15    | 3               |
| Runtz               | Exotic    | 3000            | 15    | 3               |
| Ice Cream Cake      | Exotic    | 3100            | 12    | 3               |
| Wedding Cake        | Top Shelf | 3400            | 10    | 4               |
| Apple Fritter       | Top Shelf | 3300            | 10    | 4               |
| Lemon Cherry Gelato | Top Shelf | 3600            | 8     | 5               |

### Supply

| Option                    | Default          | Description                                                  |
| ------------------------- | ---------------- | ------------------------------------------------------------ |
| `Config.Supply.interval`  | `180`            | Minutes between shipments                                    |
| `Config.Supply.jitter`    | `30`             | Random variation of the interval, in minutes                 |
| `Config.Supply.surge`     | `0.5`            | Price increase as stock runs out (`0.5` = up to 50%)         |
| `Config.Supply.announce`  | `true`           | Texts players with access when a shipment arrives            |
| `Config.Supply.startFull` | `true`           | Starts with full stock the first time                        |
| `Config.Supply.command`   | `'plugshipment'` | Staff command to bring a shipment now. `false` turns it off. |

### Reputation

| Option                   | Default     | Description                                                              |
| ------------------------ | ----------- | ------------------------------------------------------------------------ |
| `Config.Rep.enabled`     | `true`      | With `false`, everyone is treated as Regular, with no discounts or fakes |
| `Config.Rep.max`         | `1000`      | Highest reputation                                                       |
| `Config.Rep.command`     | `'plugrep'` | Command that shows your standing. `false` turns it off.                  |
| `Config.Rep.crowdLimit`  | `1`         | Other players allowed near the meet. With more, he leaves.               |
| `Config.Rep.crowdRadius` | `30.0`      | Distance used for the crowd check                                        |
| `Config.Rep.lateAfter`   | `0.6`       | Arriving after this share of the meet time counts as late                |

Default tiers:

| Tier       | Reputation | Most pounds | Discount | Chance of a fake | Meet spots   |
| ---------- | ---------- | ----------- | -------- | ---------------- | ------------ |
| Stranger   | 0          | 2           | 0%       | 30%              | Farther away |
| Known Face | 100        | 3           | 3%       | 20%              | Any          |
| Regular    | 300        | 5           | 6%       | 12%              | Any          |
| Trusted    | 600        | 8           | 10%      | 5%               | Nearby       |
| Family     | 900        | 12          | 15%      | 0%               | Nearby       |

Reputation rises with completed deals (+20, plus 4 per pound, plus 10 for arriving on time) and with catching a fake (+10). It drops for:

| Event                          | Change |
| ------------------------------ | ------ |
| Cancelling                     | -15    |
| Not showing up                 | -45    |
| Arriving and not buying        | -25    |
| Arriving late                  | -10    |
| Bringing a crowd               | -30    |
| Falsely accusing him of a fake | -25    |

Change the amounts in `Config.Rep.gain` and `Config.Rep.loss`.

### Inspection

| Option                    | Default    | Description                                              |
| ------------------------- | ---------- | -------------------------------------------------------- |
| `Config.Inspect.enabled`  | `true`     | Allows inspecting bags in the trunk                      |
| `Config.Inspect.fakeWith` | `'reggie'` | Strain used for fakes. Only better strains can be faked. |
| `Config.Inspect.noise`    | `8`        | Random variation in the inspection ratings               |

### Scale and packaging

| Option                           | Default                  | Description                                                                                          |
| -------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `Config.Scale.maxPerPlayer`      | `2`                      | Scales a character can have placed                                                                   |
| `Config.Scale.persist`           | `true`                   | Keeps placed scales across restarts                                                                  |
| `Config.Scale.ownerOnlyPickup`   | `false`                  | Only the owner can pick up a scale                                                                   |
| `Config.Scale.gizmo`             | `true`                   | Uses `object_gizmo` to position the scale, when it is running                                        |
| `Config.ScaleUI.enabled`         | `true`                   | Hands-on weighing and sealing screens. With `false`, progress bars are used instead.                 |
| `Config.ScaleUI.drift`           | `0.3`                    | How far an uncalibrated scale can read off, in grams. The package always gets the true weight.       |
| `Config.ScaleUI.calibrationItem` | `'calibration_weight'`   | Item used to calibrate. `false` makes scales always exact. Calibration lasts until the next restart. |
| `Config.ScaleUI.spill`           | `0.06`                   | Share of weed that can spill when packaging (at most `spillMax`, 1.5 g)                              |
| `Config.ReturnEmptyContainers`   | `true`                   | Gives back emptied bags and jars after transferring                                                  |
| `Config.Amounts`                 | Gram to Pound            | Preset weights in the weigh menu                                                                     |
| `Config.CustomWeight`            | `min = 0.5`, `max = 448` | Limits for custom weights                                                                            |
| `Config.Stations`                | None                     | Fixed packaging tables that need no scale item. Example in the config.                               |

### Packaging

| Container          | Supply item                          | Holds | Package item  |
| ------------------ | ------------------------------------ | ----- | ------------- |
| Small Plastic Bag  | `bag_small`                          | 7 g   | `weed_bag`    |
| Medium Plastic Bag | `bag_medium`                         | 28 g  | `weed_bag`    |
| Large Plastic Bag  | `bag_large`                          | 448 g | `weed_bag`    |
| Glass Jar          | `glass_jar`                          | 28 g  | `weed_jar`    |
| Vacuum-Sealed Bag  | `vacuum_bag` (needs `vacuum_sealer`) | 448 g | `weed_vacuum` |
| Mylar Bag (3.5g)   | `mylar_bag_eighth`                   | 3.5 g | `weed_mylar`  |
| Mylar Bag (28g)    | `mylar_bag_oz`                       | 28 g  | `weed_mylar`  |

`Config.BagDesigns` holds the 13 mylar designs and their shop prices:

* Kraft Window
* Big Rome Reserve
* Zaza
* Premium Gas
* Candy Shop
* Exotic Pack
* Evergreen Farms
* Highline
* Coastal Craft
* Gold Leaf Reserve
* Sunset Supply Co.
* Green Cross Rx
* Night Shift

### Smell

| Option                          | Default                            | Description                                                       |
| ------------------------------- | ---------------------------------- | ----------------------------------------------------------------- |
| `Config.Smell.enabled`          | `true`                             | Turns smell on or off                                             |
| `Config.Smell.packaging`        | Loose `1.00` to vacuum `0.02`      | How much smell each packaging lets through                        |
| `Config.Smell.levels`           | Faint, Noticeable, Strong, Reeking | Smell levels and the distance at which each is noticed            |
| `Config.Smell.vehicle.enabled`  | `true`                             | Weed in a vehicle's trunk and glovebox gives the vehicle a smell  |
| `Config.Smell.passive.enabled`  | `true`                             | On-duty police nearby get a notice when they catch a smell        |
| `Config.Smell.passive.cooldown` | `90`                               | Seconds before the same person can trigger another notice         |
| `Config.Smell.sniff.command`    | `'sniff'`                          | Police command to sniff the nearest player or vehicle             |
| `Config.Smell.warnAt`           | `'Strong'`                         | Warns the carrier from this level. `false` turns the warning off. |

### Supply shop

| Option                  | Default                         | Description                 |
| ----------------------- | ------------------------------- | --------------------------- |
| `Config.Shop.enabled`   | `true`                          | Turns the shop on or off    |
| `Config.Shop.label`     | `'Smoke on the Water · Supply'` | Shop name                   |
| `Config.Shop.payment`   | `'money'`                       | Payment item                |
| `Config.Shop.locations` | One location in Vespucci        | Where the clerk stands      |
| `Config.Shop.blip`      | `Smoke Shop Supply`             | Map blip. `false` hides it. |

Default prices: digital scale 350, small bag 1, medium bag 2, large bag 5, glass jar 20, vacuum bag 4, vacuum sealer 850, calibration weight 45, plus every mylar design in both sizes.

### Texts

`Config.Text` holds every message, prompt and line of dialogue, including Big Rome's texts and the deal dialogue. Edit them to change the wording or translate them. Placeholders such as `%s` and `{total}` must stay in place.

## Usage

How players text the plug, complete trunk deals, break weed down at a scale, and how police and staff use the system.

### Ordering from the plug

1. Text Big Rome's number on LB Phone (`4205550420` by default). Send `menu` (or "prices", "what you got") to see the strains you can buy, with today's price per pound and stock.
2. Order in plain words, for example `2 og and a gelato` or `1 lb of runtz`. Send `usual` to repeat your last order.
3. He replies with the order total and a meet spot, sends a map pin, and sets a waypoint. You have 10 minutes to get there. Come alone: if too many other players are close by, he leaves.
4. Send `cancel` to call the meet off. Cancelling lowers your reputation.

Higher reputation tiers unlock more strains, larger orders and discounts. Use `/plugrep` to see your tier, progress, perks and deal history.

### The deal

1. At the meet, Big Rome pulls up, gets out and opens his trunk. Use **Look in the trunk**.
2. Pick the bags you want. Inspect a bag to check its smell, look and feel.
3. If a bag does not match the strain you paid for, call him out. A correct call reprices the bag and raises your reputation. A false accusation lowers it.
4. Count out the cash and hand it over. The pounds go into your inventory as `weed_pound` items.

Other players nearby can see the deal happen.

### Breaking it down

1. Use a `digital_scale` to set a scale down in front of you.
2. Use the scale to open its menu:

| Option              | What it does                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Weigh out a portion | Weigh weed by hand into `weed_loose`: drag handfuls, buds and pinches onto the plate. Choose a preset weight or weigh freely. |
| Package loose weed  | Put loose weed into a bag, jar, vacuum bag or mylar pouch, then seal it.                                                      |
| Open & transfer     | Move weight between containers of the same strain. Emptied containers are returned.                                           |
| Check a weight      | Weigh a package                                                                                                               |
| Calibrate scale     | Calibrate with a `calibration_weight` so the scale reads true                                                                 |
| Pick up scale       | Take the scale back                                                                                                           |

An uncalibrated scale can read up to 0.3 g off, but packages always store the true weight. Calibration lasts until the next server restart.

Each container is sealed by hand. A poor seal lets more smell through, and a little weed can spill while packaging.

Buy scales, calibration weights, the vacuum sealer and packaging at the supply shop (**Smoke Shop Supply** on the map).

### Smell

Weed gives off a smell based on its weight, packaging, seal and strain:

* Loose weed and pounds smell the most.
* Jars, mylar bags and vacuum seals smell the least.
* Handling weed also leaves a smell on your clothes that fades over time.

You get a warning once you smell strongly.

On-duty police close by get an anonymous notice when they catch a smell. Police can also check players and vehicles directly:

* with **Smell for cannabis** and **Smell the vehicle**, when ox\_target is used;
* with `/sniff`, which checks the nearest player, or the nearest vehicle if no player is close.

### Commands

| Command         | Arguments      | Permission                        | Description                                                        |
| --------------- | -------------- | --------------------------------- | ------------------------------------------------------------------ |
| `/plugrep`      | `[server id]`  | Everyone; staff for other players | Shows your reputation. Staff can view and change another player's. |
| `/sniff`        |                | Police jobs                       | Sniffs the nearest player or vehicle                               |
| `/plugspot`     |                | Everyone                          | Copies your position as a meet spot line for `config.lua`          |
| `/plugmeet`     | `[id] [order]` | Staff                             | Starts a meet for a player without a phone, in phone mode          |
| `/plugshipment` |                | Staff                             | Brings a shipment now                                              |
| `/plugmove`     |                | Staff                             | Moves the plug to his next location, in spot mode with rotation on |

### Controls

| Action                               | Key                | Rebindable                       |
| ------------------------------------ | ------------------ | -------------------------------- |
| Interact, when \[E] prompts are used | E                  | No                               |
| Cancel a progress bar                | ox\_lib cancel key | Yes, under ox\_lib's key binding |

### Administration

Staff are the server console, players with the `command` ACE permission, ESX groups in `Config.AdminGroups`, and QBCore permissions in `Config.QBAdminPerms`. On ESX, the staff commands also follow ESX's own command permissions for those groups.

With `/plugrep <server id>`, staff can set a player's reputation, give or take reputation, and reset their standing.

## Inventory Items

Weed Plug & Breakdown System items with their ox\_inventory definitions, images and metadata.

The Weed Plug & Breakdown System uses 16 ox\_inventory items: tools, weed packages and packaging supplies.

### Item list

| Item                 | Label                     | Weight | Description                                       |
| -------------------- | ------------------------- | ------ | ------------------------------------------------- |
| `digital_scale`      | Digital Scale             | 450    | Places a scale for weighing and packaging         |
| `calibration_weight` | Calibration Weight (100g) | 100    | Calibrates a scale so it reads true. Not used up. |
| `vacuum_sealer`      | Vacuum Sealer             | 1800   | Needed to seal vacuum bags                        |
| `weed_pound`         | Pound of Weed             | 20     | A pound bought from the plug                      |
| `weed_loose`         | Loose Weed                | 0      | Weighed out, not packaged yet                     |
| `weed_bag`           | Bag of Weed               | 2      | Packaged in a plastic bag                         |
| `weed_jar`           | Jar of Weed               | 140    | Packaged in a glass jar                           |
| `weed_vacuum`        | Vacuum-Sealed Weed        | 8      | Vacuum-sealed brick                               |
| `weed_mylar`         | Mylar Bag of Weed         | 2      | Packaged in a printed mylar pouch                 |
| `bag_small`          | Small Plastic Bag         | 2      | Holds up to 7 g                                   |
| `bag_medium`         | Medium Plastic Bag        | 3      | Holds up to 28 g                                  |
| `bag_large`          | Large Plastic Bag         | 5      | Holds up to a pound                               |
| `glass_jar`          | Glass Jar                 | 140    | Holds up to 28 g                                  |
| `vacuum_bag`         | Vacuum Seal Bag           | 8      | Holds up to a pound                               |
| `mylar_bag_eighth`   | Mylar Bag (3.5g)          | 2      | Holds an eighth                                   |
| `mylar_bag_oz`       | Mylar Bag (28g)           | 4      | Holds an ounce                                    |

The weed items carry their weight in metadata, so a package's real carry weight is its base weight plus the weed inside it. A pound weighs 448 g.

### Add the items

Paste these definitions into `ox_inventory/data/items.lua`, inside the `return { }` table. They are the contents of `install/ITEMS/ADD TO ITEMS.LUA.txt`.

```lua ox\_inventory/data/items.lua
['digital_scale'] = {
    label = 'Digital Scale',
    weight = 450,
    stack = true,
    close = true,
    description = 'Pocket scale with 0.1g precision. Use it to set it down on a flat surface.',
    client = {
        export = 'ms_weedbreakdown.useScale'
    }
},

['calibration_weight'] = {
    label = 'Calibration Weight (100g)',
    weight = 100,
    stack = true,
    close = true,
    description = 'Stainless 100g test weight. Use it at a digital scale to make it read true.'
},

['vacuum_sealer'] = {
    label = 'Vacuum Sealer',
    weight = 1800,
    stack = false,
    close = true,
    description = 'Countertop vacuum sealer. Needed to seal vacuum bags at a scale.'
},

['weed_pound'] = {
    label = 'Pound of Weed',
    weight = 20,
    stack = false,
    close = true,
    description = 'A pound in a big zip bag. You can smell it through the plastic.'
},

['weed_loose'] = {
    label = 'Loose Weed',
    weight = 0,
    stack = false,
    close = true,
    description = 'Weighed out, not packaged yet.'
},

['weed_bag'] = {
    label = 'Bag of Weed',
    weight = 2,
    stack = false,
    close = true,
    description = 'Plastic bag of weed.'
},

['weed_jar'] = {
    label = 'Jar of Weed',
    weight = 140,
    stack = false,
    close = true,
    description = 'Sealed glass jar of weed.'
},

['weed_vacuum'] = {
    label = 'Vacuum-Sealed Weed',
    weight = 8,
    stack = false,
    close = true,
    description = 'Vacuum-sealed brick of weed. Barely any smell.'
},

['weed_mylar'] = {
    label = 'Mylar Bag of Weed',
    weight = 2,
    stack = false,
    close = true,
    description = 'Heat-sealed custom mylar bag of weed.'
},

['bag_small'] = {
    label = 'Small Plastic Bag',
    weight = 2,
    stack = true,
    close = true,
    description = 'Holds up to 7g.'
},

['bag_medium'] = {
    label = 'Medium Plastic Bag',
    weight = 3,
    stack = true,
    close = true,
    description = 'Holds up to 28g.'
},

['bag_large'] = {
    label = 'Large Plastic Bag',
    weight = 5,
    stack = true,
    close = true,
    description = 'Holds up to a full pound.'
},

['glass_jar'] = {
    label = 'Glass Jar',
    weight = 140,
    stack = true,
    close = true,
    description = 'Airtight jar. Holds up to 28g.'
},

['vacuum_bag'] = {
    label = 'Vacuum Seal Bag',
    weight = 8,
    stack = true,
    close = true,
    description = 'Heavy embossed bag for a vacuum sealer. Holds up to a full pound.'
},

-- The mylar design (Zaza, Gold Leaf, ...) is stored in metadata,
-- so these two items cover all 13 designs.
['mylar_bag_eighth'] = {
    label = 'Mylar Bag (3.5g)',
    weight = 2,
    stack = true,
    close = true,
    description = 'Printed smell-proof mylar pouch. Holds an eighth.'
},

['mylar_bag_oz'] = {
    label = 'Mylar Bag (28g)',
    weight = 4,
    stack = true,
    close = true,
    description = 'Printed smell-proof mylar pouch. Holds an ounce.'
},
```

> [!WARNING]
> Keep the item names unchanged. The pound, loose and scale item names can be changed in `Config.Items`, but the new names must match `items.lua` exactly.

### Images

Copy all 32 images from `install/IMAGES/` into `ox_inventory/web/images/`. Besides one image per item, the folder contains:

* `weed_bag_small`, `weed_bag_medium` and `weed_bag_large`, which bags show depending on their size;
* `mylar_kraft` through `mylar_nightshift`, one per mylar design.

Packages pick these images through their metadata, so they must be present even though no item uses those names.

### Metadata

Weed packages show these fields in the item tooltip:

| Field      | Description                                       |
| ---------- | ------------------------------------------------- |
| Strain     | The strain inside                                 |
| Weight     | Exact weight in grams                             |
| Packaging  | The container type, and the design for mylar bags |
| Package ID | A unique ID in the form `WD-XXXXXXXX`             |
| Source     | Where the weed came from                          |
| Packaged   | The date it was packaged, in `Config.DateFormat`  |

## Database

Tables the Weed Plug & Breakdown System creates to save placed scales, strain stock and reputation.

The Weed Plug & Breakdown System creates its tables automatically the first time it starts with `oxmysql` connected. You do not need to import an SQL file.

### Tables

| Table                     | Purpose                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------ |
| `ms_weedbreakdown_scales` | Placed scales and their positions, so they survive restarts (`Config.Scale.persist`) |
| `ms_weedbreakdown_supply` | Current stock per strain and the time of the next shipment                           |
| `ms_weedbreakdown_rep`    | Each character's reputation, last order and deal history                             |

### Import the SQL file manually

Only needed if your database user is not allowed to create tables. Import `ms_weedbreakdown/sql/install.sql` into your server database before you start the resource.

## Exports and Integrations

Server exports for stock, reputation, plug access and smell in the Weed Plug & Breakdown System.

The Weed Plug & Breakdown System offers server exports for your other scripts, for example a selling script that rewards reputation or a police script that reads smell levels.

### Stock

| Export                        | Returns                       | Description                                    |
| ----------------------------- | ----------------------------- | ---------------------------------------------- |
| `GetStock(strainKey)`         | number, or `nil` if unlimited | Current stock of one strain                    |
| `GetStock()`                  | `{ [strainKey] = number }`    | Stock of every strain. `-1` means unlimited.   |
| `SetStock(strainKey, amount)` | boolean                       | Sets a strain's stock, up to its `stock` limit |
| `Shipment()`                  | `{ { key, label, qty } }`     | Brings a shipment now and returns what arrived |

### Reputation and access

| Export                  | Returns                    | Description                                                   |
| ----------------------- | -------------------------- | ------------------------------------------------------------- |
| `GetRep(source)`        | number or `nil`            | A player's reputation                                         |
| `AddRep(source, delta)` | `oldTier, newTier, newRep` | Adds or removes reputation. Use a negative `delta` to remove. |
| `HasPlugAccess(source)` | boolean                    | Whether a player may text and buy from the plug               |

```lua Your resource (server)
-- Reward reputation after a street sale
exports.ms_weedbreakdown:AddRep(source, 5)
```

### Smell

These exports exist only while `Config.Smell.enabled` is `true`.

| Export                           | Returns                    | Description                                                               |
| -------------------------------- | -------------------------- | ------------------------------------------------------------------------- |
| `GetPlayerSmell(source)`         | `{ score, level, radius }` | A player's current smell                                                  |
| `GetVehicleSmell(vehicle)`       | `{ score, level, radius }` | A vehicle's smell, including its occupants. Takes a server entity handle. |
| `AddSmellResidue(source, grams)` |                            | Adds smell to a player's clothes, as if they handled that much weed       |

```lua Your resource (server)
local smell = exports.ms_weedbreakdown:GetPlayerSmell(source)
if smell and smell.level == 'Reeking' then
    -- react to a strong smell
end
```

### Spot mode

| Export       | Returns           | Description                                                  |
| ------------ | ----------------- | ------------------------------------------------------------ |
| `GetPlug()`  | `{ open, spots }` | Whether the plug is open, and his locations                  |
| `MovePlug()` | boolean           | Moves him to the next location. Works only with rotation on. |

### Phone

Phone mode uses LB Phone. Big Rome's replies are sent as LB Phone text messages from `Config.Plug.phone.number`. No other phone resources are supported.

## Troubleshooting

Fixes for common Weed Plug & Breakdown System problems, console messages and item issues.

### Common issues

### The server console shows "no framework found"

**Cause:** No supported framework started before the resource.

**Solution:** Start `es_extended`, `qb-core` or `qbx_core` before `ms_weedbreakdown`, or set `Config.Framework`.

### The server console shows `missing ox_inventory item "<name>" - add it from install/ITEMS`

**Cause:** That item is not in `ox_inventory/data/items.lua`.

**Solution:** Add the items from `install/ITEMS/ADD TO ITEMS.LUA.txt` (see [Inventory Items](#inventory-items)), then restart the server.

### The server console shows "Config.Plug.mode is 'phone' but lb-phone is not running"

**Cause:** LB Phone is not started, so nobody can text the plug.

**Solution:** Start `lb-phone` before `ms_weedbreakdown`, or set `Config.Plug.mode = 'spot'`.

### The F8 console shows "ox\_target is not running - using \[E] prompts instead"

**Cause:** `Config.Interaction.mode` is `'target'`, but ox\_target is not started.

**Solution:** Start `ox_target` before `ms_weedbreakdown`, or set `Config.Interaction.mode = 'textui'`.

### Big Rome replies "I'm tied up right now."

**Cause:** Every meet spot is in use. Each spot holds one meet at a time, and only one spot ships active.

**Solution:** Add more spots to `Config.Plug.meet.spots`. See [Meet spots](#configuration).

### Big Rome replies "Wrong number."

**Cause:** The access list is on (`Config.Plug.access.enabled = true`) and the player is not on it.

**Solution:** Add the player's identifier to `Config.Plug.access.identifiers`.

### Big Rome replies "Who is this?"

**Cause:** The player has a job listed in `Config.Police.blockedJobs.purchase` (police and sheriff by default).

**Solution:** This is by design.

### Big Rome replies "Too hot right now. Hit me later."

**Cause:** Fewer police are online than `Config.Police.minOnline.purchase` requires.

**Solution:** Wait for more police, or lower the value.

### Big Rome replies "Just saw you."

**Cause:** The purchase cooldown is still running (`Config.Plug.cooldown`, 5 minutes by default).

**Solution:** Wait for the cooldown to end.

### Package icons are missing

**Cause:** The images were not copied. Bags and mylar pouches use their own images through metadata.

**Solution:** Copy all files from `install/IMAGES/` into `ox_inventory/web/images/`.

### The scale reads the wrong weight

**Cause:** The scale is not calibrated. Uncalibrated scales read up to 0.3 g off; the package still gets the true weight.

**Solution:** Use **Calibrate scale** with a `calibration_weight`. Calibration resets when the server restarts.

### A model "could not be loaded"

**Cause:** A ped, vehicle or prop model in the config does not exist.

**Solution:** Check the model names in `Config.Plug.ped`, `Config.Plug.meet.vehicle`, `Config.Shop.ped` and `Config.Props`.

### General checks

* Start order: `oxmysql`, `ox_lib`, your framework, `ox_inventory`, `ox_target`, `lb-phone`, then `ms_weedbreakdown`.
* Restart the server after adding items.
* Check the server console and the `F8` client console for lines starting with `[ms_weedbreakdown]`.

Still having trouble? See [Support & Contact](https://mythic-scripts.gitbook.io/mythic-scripts-documentation/support/support-and-contact.md).
