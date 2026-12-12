# Effect conversion audit

Effect 4.2.1 · oxlint-plugin-effect 0.5.0 · Node and browser code

Of 18 public Base64 and hex schemas and standalone conversion helpers, 14 have no explicit catalog target. All 18 are stable. Across the 98 Schema conversions below, only five are explicit targets. A missing target can still have a related rule. For example, the plugin already suggests NetAddress.ipFromString for net.isIP, while Schema.IpAddressFromString is a distinct choice at a decoding boundary.

## Choosing a replacement

| Input and intended output | Standalone operation | Schema for a field or boundary |
| --- | --- | --- |
| Standard Base64 → UTF-8 | Base64.decodeString | Schema.StringFromBase64 |
| Standard Base64 → bytes | Base64.decode | Schema.Uint8ArrayFromBase64 |
| URL-safe Base64 → UTF-8 | Base64Url.decodeString | Schema.StringFromBase64Url |
| URL-safe Base64 → bytes | Base64Url.decode | Schema.Uint8ArrayFromBase64Url |
| Hex → UTF-8 | Hex.decodeString | Schema.StringFromHex |
| Hex → bytes | Hex.decode | Schema.Uint8ArrayFromHex |

Encoding runs the schema in reverse. For direct operations choose Base64.encode, Base64.encodeUnpadded, Base64Url.encode, Base64Url.encodePadded or Hex.encode. Base64.decodeLenient accepts both alphabets and optional padding. A validation-only use can call Schema.isBase64 or Schema.isBase64Url through a string check.

## Where a lint recommendation is useful

| Pattern to inspect | Candidate | Required distinction |
| --- | --- | --- |
| Buffer.from(value, encoding).toString('utf8') | Base64.decodeString, Base64Url.decodeString or Hex.decodeString | Match a known encoding and handle the Result. Check malformed input and BOM behavior. |
| Buffer.from(text, 'utf8').toString(encoding) | Base64.encode, Base64Url.encode or Hex.encode | Confirm the source is text and preserve padding. |
| Uint8Array.fromBase64 or bytes.toBase64 | Base64 or Base64Url | Inspect alphabet, omitPadding and lastChunkHandling. Skip unknown options. |
| Uint8Array.fromHex or bytes.toHex | Hex.decode or Hex.encode | Keep failure handling explicit. In-place setFromHex and setFromBase64 have different mutation contracts. |
| atob or btoa | Inspect binary strings separately | btoa('é') produced 6Q== while Schema.StringFromBase64 encoded the same text as w6k=. Decoding /w== as text produced U+FFFD and decoding to bytes preserved 255. |
| Parsing URL, query or form input | Schema.URLFromString, Schema.fromURLSearchParams, Schema.fromFormData | Check relative URLs, repeated keys, files and missing fields. |
| Converting user input to numbers | Schema.FiniteFromString, Schema.BigIntFromString, Schema.BigDecimalFromString | Check radix, partial strings, precision and nonfinite values. |
| Dates, durations and headers | Schema.DateTimeUtcFromMillis, Schema.DurationFromIsoString, Schema.RetryAfterFromString | Identify units, time zone and whether a value is a date or delay. |
| Addresses and CIDR | Schema.IpAddressFromString, Schema.IpInterfaceFromString, Schema.IpNetworkFromString | Preserve host bits for interfaces. A network prefix requires zero host bits. |

## Scope

Each row names a public runtime export present in the installed declaration inventory. Source locations are relative to node_modules. The last column lists native keys for that exact target in the catalog before preset filtering. A dash indicates no exact mapping. No new bans were added.

The Schema set includes every public XFromY value, the JSON, URL query and form builders, Trim, TemplateLiteralParser, ArrayEnsure and toCodecArrayFromSingle. The remaining sections separate related validators, reusable conversions, format parsers, encoders and selected adjacent text and HTTP utilities. Generic combinators, type-only declarations, internal helpers and unrelated protocol-specific APIs are outside this list. Different layers may implement the same operation. Only the specific Base64 examples above were exercised for this audit.

## Base64, hex and URI components

7 APIs, 4 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.StringFromBase64` | stable | `effect/src/Schema.ts:10383` | — |
| `effect/Schema.StringFromBase64Url` | stable | `effect/src/Schema.ts:10414` | — |
| `effect/Schema.StringFromHex` | stable | `effect/src/Schema.ts:10445` | — |
| `effect/Schema.StringFromUriComponent` | stable | `effect/src/Schema.ts:10494` | encodeURIComponent, decodeURIComponent |
| `effect/Schema.Uint8ArrayFromBase64` | stable | `effect/src/Schema.ts:10650` | Uint8Array.fromBase64 |
| `effect/Schema.Uint8ArrayFromBase64Url` | stable | `effect/src/Schema.ts:10679` | — |
| `effect/Schema.Uint8ArrayFromHex` | stable | `effect/src/Schema.ts:10713` | Uint8Array.fromHex |

## Numbers, sizes and versions

11 APIs, 10 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.BigDecimalFromString` | stable | `effect/src/Schema.ts:10907` | — |
| `effect/Schema.BigIntFromString` | stable | `effect/src/Schema.ts:10308` | — |
| `effect/Schema.BooleanFromBit` | stable | `effect/src/Schema.ts:10574` | — |
| `effect/Schema.ByteSizeFromBigInt` | unstable | `effect/src/Schema.ts:11128` | — |
| `effect/Schema.ByteSizeFromNumber` | unstable | `effect/src/Schema.ts:11152` | — |
| `effect/Schema.ByteSizeFromString` | unstable | `effect/src/Schema.ts:11108` | — |
| `effect/Schema.FiniteFromString` | stable | `effect/src/Schema.ts:10266` | — |
| `effect/Schema.NumberFromString` | stable | `effect/src/Schema.ts:10237` | Number.parseInt, parseInt |
| `effect/Schema.RationalFromString` | unstable | `effect/src/Schema.ts:11013` | — |
| `effect/Schema.SemVerFromString` | unstable | `effect/src/Schema.ts:17131` | — |
| `effect/Schema.SemVerRangeFromString` | unstable | `effect/src/Schema.ts:17213` | — |

## Dates, time zones and durations

13 APIs, 13 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.DateFromMillis` | stable | `effect/src/Schema.ts:9789` | — |
| `effect/Schema.DateFromString` | stable | `effect/src/Schema.ts:9749` | — |
| `effect/Schema.DateTimeUtcFromDate` | stable | `effect/src/Schema.ts:11712` | — |
| `effect/Schema.DateTimeUtcFromHttpDate` | unstable | `effect/src/Schema.ts:11809` | — |
| `effect/Schema.DateTimeUtcFromMillis` | stable | `effect/src/Schema.ts:11846` | — |
| `effect/Schema.DateTimeUtcFromString` | stable | `effect/src/Schema.ts:11750` | — |
| `effect/Schema.DateTimeZonedFromString` | stable | `effect/src/Schema.ts:12129` | — |
| `effect/Schema.DurationFromIsoString` | stable | `effect/src/Schema.ts:13979` | — |
| `effect/Schema.DurationFromMillis` | stable | `effect/src/Schema.ts:13945` | — |
| `effect/Schema.DurationFromNanos` | stable | `effect/src/Schema.ts:13912` | — |
| `effect/Schema.DurationFromString` | stable | `effect/src/Schema.ts:13881` | — |
| `effect/Schema.TimeZoneFromString` | stable | `effect/src/Schema.ts:12039` | — |
| `effect/Schema.TimeZoneNamedFromString` | stable | `effect/src/Schema.ts:11961` | — |

## HTTP, forms and serialization

9 APIs, 8 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.JsonFromUrlParamsField` | unstable | `effect/src/Schema.ts:16585` | — |
| `effect/Schema.LinkHeaderFromString` | unstable | `effect/src/Schema.ts:16487` | — |
| `effect/Schema.RecordFromCookies` | unstable | `effect/src/Schema.ts:16280` | — |
| `effect/Schema.RecordFromUrlParams` | unstable | `effect/src/Schema.ts:16653` | — |
| `effect/Schema.RetryAfterFromString` | unstable | `effect/src/Schema.ts:16430` | — |
| `effect/Schema.URLFromString` | stable | `effect/src/Schema.ts:9656` | — |
| `effect/Schema.fromFormData` | stable | `effect/src/Schema.ts:10079` | — |
| `effect/Schema.fromJsonString` | stable | `effect/src/Schema.ts:9836` | JSON.parse, JSON.stringify |
| `effect/Schema.fromURLSearchParams` | stable | `effect/src/Schema.ts:10206` | — |

## Text

2 APIs, 2 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.TemplateLiteralParser` | stable | `effect/src/Schema.ts:2964` | — |
| `effect/Schema.Trim` | stable | `effect/src/Schema.ts:10354` | — |

## Network addresses

29 APIs, 29 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.DomainNameFromString` | experimental | `effect/src/Schema.ts:13534` | — |
| `effect/Schema.HostFromString` | experimental | `effect/src/Schema.ts:13630` | — |
| `effect/Schema.HostPortFromString` | experimental | `effect/src/Schema.ts:13677` | — |
| `effect/Schema.InetAddressFromString` | unstable | `effect/src/Schema.ts:13409` | — |
| `effect/Schema.IpAddressFromString` | unstable | `effect/src/Schema.ts:12333` | — |
| `effect/Schema.IpInterfaceFromString` | unstable | `effect/src/Schema.ts:13177` | — |
| `effect/Schema.IpLinkLocalAddressFromString` | unstable | `effect/src/Schema.ts:12769` | — |
| `effect/Schema.IpLoopbackAddressFromString` | unstable | `effect/src/Schema.ts:12717` | — |
| `effect/Schema.IpMulticastAddressFromString` | unstable | `effect/src/Schema.ts:12403` | — |
| `effect/Schema.IpNetworkFromString` | unstable | `effect/src/Schema.ts:13318` | — |
| `effect/Schema.IpUnicastAddressFromString` | unstable | `effect/src/Schema.ts:12507` | — |
| `effect/Schema.IpUnspecifiedAddressFromString` | unstable | `effect/src/Schema.ts:12821` | — |
| `effect/Schema.Ipv4AddressFromString` | unstable | `effect/src/Schema.ts:12239` | — |
| `effect/Schema.Ipv4BroadcastAddressFromString` | unstable | `effect/src/Schema.ts:12613` | — |
| `effect/Schema.Ipv4InterfaceFromString` | unstable | `effect/src/Schema.ts:13083` | — |
| `effect/Schema.Ipv4NetworkFromString` | unstable | `effect/src/Schema.ts:13224` | — |
| `effect/Schema.Ipv4PrivateAddressFromString` | unstable | `effect/src/Schema.ts:12873` | — |
| `effect/Schema.Ipv6AddressFromString` | unstable | `effect/src/Schema.ts:12286` | — |
| `effect/Schema.Ipv6InterfaceFromString` | unstable | `effect/src/Schema.ts:13130` | — |
| `effect/Schema.Ipv6NetworkFromString` | unstable | `effect/src/Schema.ts:13271` | — |
| `effect/Schema.Ipv6UniqueLocalAddressFromString` | unstable | `effect/src/Schema.ts:12927` | — |
| `effect/Schema.MacAddressFromString` | unstable | `effect/src/Schema.ts:12192` | — |
| `effect/Schema.MacBroadcastAddressFromString` | unstable | `effect/src/Schema.ts:12665` | — |
| `effect/Schema.MacLocallyAdministeredAddressFromString` | unstable | `effect/src/Schema.ts:12981` | — |
| `effect/Schema.MacMulticastAddressFromString` | unstable | `effect/src/Schema.ts:12455` | — |
| `effect/Schema.MacUnicastAddressFromString` | unstable | `effect/src/Schema.ts:12559` | — |
| `effect/Schema.MacUniversallyAdministeredAddressFromString` | unstable | `effect/src/Schema.ts:13035` | — |
| `effect/Schema.ScopedIpv6LiteralFromString` | experimental | `effect/src/Schema.ts:13582` | — |
| `effect/Schema.UnixPathAddressFromString` | unstable | `effect/src/Schema.ts:13457` | — |

## Optional values and containers

9 APIs, 9 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.ArrayEnsure` | stable | `effect/src/Schema.ts:4828` | — |
| `effect/Schema.OptionFromNullOr` | stable | `effect/src/Schema.ts:16106` | — |
| `effect/Schema.OptionFromNullishOr` | stable | `effect/src/Schema.ts:16165` | — |
| `effect/Schema.OptionFromOptional` | stable | `effect/src/Schema.ts:16718` | — |
| `effect/Schema.OptionFromOptionalKey` | stable | `effect/src/Schema.ts:16688` | — |
| `effect/Schema.OptionFromOptionalNullOr` | stable | `effect/src/Schema.ts:16751` | — |
| `effect/Schema.OptionFromUndefinedOr` | stable | `effect/src/Schema.ts:16135` | — |
| `effect/Schema.RedactedFromValue` | stable | `effect/src/Schema.ts:16912` | — |
| `effect/Schema.toCodecArrayFromSingle` | stable | `effect/src/Schema.ts:18486` | — |

## Cryptographic keys

18 APIs, 18 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.AeadKeyFromBytes` | unstable | `effect/src/Schema.ts:14678` | — |
| `effect/Schema.AeadKeyFromFormat` | unstable | `effect/src/Schema.ts:14703` | — |
| `effect/Schema.CipherKeyFromBytes` | unstable | `effect/src/Schema.ts:14765` | — |
| `effect/Schema.CipherKeyFromFormat` | unstable | `effect/src/Schema.ts:14791` | — |
| `effect/Schema.KeyAgreementPrivateKeyFromBytes` | unstable | `effect/src/Schema.ts:15148` | — |
| `effect/Schema.KeyAgreementPrivateKeyFromFormat` | unstable | `effect/src/Schema.ts:15176` | — |
| `effect/Schema.KeyAgreementPublicKeyFromBytes` | unstable | `effect/src/Schema.ts:15050` | — |
| `effect/Schema.KeyAgreementPublicKeyFromFormat` | unstable | `effect/src/Schema.ts:15076` | — |
| `effect/Schema.KeyWrapKeyFromBytes` | unstable | `effect/src/Schema.ts:15236` | — |
| `effect/Schema.KeyWrapKeyFromFormat` | unstable | `effect/src/Schema.ts:15262` | — |
| `effect/Schema.KeyWrapPrivateKeyFromFormat` | unstable | `effect/src/Schema.ts:15399` | — |
| `effect/Schema.KeyWrapPublicKeyFromFormat` | unstable | `effect/src/Schema.ts:15328` | — |
| `effect/Schema.MacKeyFromBytes` | unstable | `effect/src/Schema.ts:14598` | — |
| `effect/Schema.MacKeyFromFormat` | unstable | `effect/src/Schema.ts:14623` | — |
| `effect/Schema.SignaturePrivateKeyFromBytes` | unstable | `effect/src/Schema.ts:14953` | — |
| `effect/Schema.SignaturePrivateKeyFromFormat` | unstable | `effect/src/Schema.ts:14981` | — |
| `effect/Schema.SignaturePublicKeyFromBytes` | unstable | `effect/src/Schema.ts:14858` | — |
| `effect/Schema.SignaturePublicKeyFromFormat` | unstable | `effect/src/Schema.ts:14884` | — |

## Related schema utilities

13 APIs, 13 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Schema.encodeKeys` | stable | `effect/src/Schema.ts:3706` | — |
| `effect/Schema.isBase64` | stable | `effect/src/Schema.ts:7213` | — |
| `effect/Schema.isBase64Url` | stable | `effect/src/Schema.ts:7253` | — |
| `effect/Schema.isGUID` | stable | `effect/src/Schema.ts:7100` | — |
| `effect/Schema.isStringBigInt` | stable | `effect/src/Schema.ts:6999` | — |
| `effect/Schema.isStringFinite` | stable | `effect/src/Schema.ts:6978` | — |
| `effect/Schema.isULID` | stable | `effect/src/Schema.ts:7138` | — |
| `effect/Schema.isUUID` | stable | `effect/src/Schema.ts:7058` | — |
| `effect/Schema.toCodecGoJson` | unstable | `effect/src/Schema.ts:18607` | — |
| `effect/Schema.toCodecIso` | stable | `effect/src/Schema.ts:18337` | — |
| `effect/Schema.toCodecJson` | stable | `effect/src/Schema.ts:18291` | — |
| `effect/Schema.toCodecStringTree` | stable | `effect/src/Schema.ts:18416` | — |
| `effect/Schema.toEncoderXml` | stable | `effect/src/Schema.ts:18706` | — |

## Encoding modules

69 APIs, 64 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/encoding/Base64.decode` | stable | `effect/src/encoding/Base64.ts:74` | atob |
| `effect/encoding/Base64.decodeLenient` | stable | `effect/src/encoding/Base64.ts:238` | — |
| `effect/encoding/Base64.decodeString` | stable | `effect/src/encoding/Base64.ts:171` | — |
| `effect/encoding/Base64.encode` | stable | `effect/src/encoding/Base64.ts:45` | btoa |
| `effect/encoding/Base64.encodeUnpadded` | stable | `effect/src/encoding/Base64.ts:201` | — |
| `effect/encoding/Base64Url.decode` | stable | `effect/src/encoding/Base64Url.ts:101` | — |
| `effect/encoding/Base64Url.decodeString` | stable | `effect/src/encoding/Base64Url.ts:273` | — |
| `effect/encoding/Base64Url.encode` | stable | `effect/src/encoding/Base64Url.ts:44` | — |
| `effect/encoding/Base64Url.encodePadded` | stable | `effect/src/encoding/Base64Url.ts:73` | — |
| `effect/encoding/Csv.decode` | unstable | `effect/src/encoding/Csv.ts:635` | — |
| `effect/encoding/Csv.decodeSchema` | unstable | `effect/src/encoding/Csv.ts:907` | — |
| `effect/encoding/Csv.decodeSchemaString` | unstable | `effect/src/encoding/Csv.ts:877` | — |
| `effect/encoding/Csv.decodeString` | unstable | `effect/src/encoding/Csv.ts:517` | — |
| `effect/encoding/Csv.encode` | unstable | `effect/src/encoding/Csv.ts:1137` | — |
| `effect/encoding/Csv.encodeSchema` | unstable | `effect/src/encoding/Csv.ts:1317` | — |
| `effect/encoding/Csv.encodeSchemaString` | unstable | `effect/src/encoding/Csv.ts:1290` | — |
| `effect/encoding/Csv.encodeString` | unstable | `effect/src/encoding/Csv.ts:1015` | — |
| `effect/encoding/Hex.decode` | stable | `effect/src/encoding/Hex.ts:189` | — |
| `effect/encoding/Hex.decodeString` | stable | `effect/src/encoding/Hex.ts:268` | — |
| `effect/encoding/Hex.encode` | stable | `effect/src/encoding/Hex.ts:39` | — |
| `effect/encoding/Ini.parse` | unstable | `effect/src/encoding/Ini.ts:102` | — |
| `effect/encoding/Json5.parse` | unstable | `effect/src/encoding/Json5.ts:46` | json5#parse |
| `effect/encoding/JsonArray.decode` | unstable | `effect/src/encoding/JsonArray.ts:651` | — |
| `effect/encoding/JsonArray.decodeSchema` | unstable | `effect/src/encoding/JsonArray.ts:691` | — |
| `effect/encoding/JsonArray.decodeSchemaString` | unstable | `effect/src/encoding/JsonArray.ts:669` | — |
| `effect/encoding/JsonArray.decodeString` | unstable | `effect/src/encoding/JsonArray.ts:592` | — |
| `effect/encoding/JsonArray.encode` | unstable | `effect/src/encoding/JsonArray.ts:798` | — |
| `effect/encoding/JsonArray.encodeSchema` | unstable | `effect/src/encoding/JsonArray.ts:838` | — |
| `effect/encoding/JsonArray.encodeSchemaString` | unstable | `effect/src/encoding/JsonArray.ts:816` | — |
| `effect/encoding/JsonArray.encodeString` | unstable | `effect/src/encoding/JsonArray.ts:751` | — |
| `effect/encoding/Jsonc.parse` | unstable | `effect/src/encoding/Jsonc.ts:113` | — |
| `effect/encoding/Ndjson.decode` | unstable | `effect/src/encoding/Ndjson.ts:334` | — |
| `effect/encoding/Ndjson.decodeSchema` | unstable | `effect/src/encoding/Ndjson.ts:439` | — |
| `effect/encoding/Ndjson.decodeSchemaString` | unstable | `effect/src/encoding/Ndjson.ts:467` | — |
| `effect/encoding/Ndjson.decodeString` | unstable | `effect/src/encoding/Ndjson.ts:273` | — |
| `effect/encoding/Ndjson.duplex` | unstable | `effect/src/encoding/Ndjson.ts:494` | — |
| `effect/encoding/Ndjson.duplexSchema` | unstable | `effect/src/encoding/Ndjson.ts:716` | — |
| `effect/encoding/Ndjson.duplexSchemaString` | unstable | `effect/src/encoding/Ndjson.ts:833` | — |
| `effect/encoding/Ndjson.duplexString` | unstable | `effect/src/encoding/Ndjson.ts:606` | — |
| `effect/encoding/Ndjson.encode` | unstable | `effect/src/encoding/Ndjson.ts:137` | — |
| `effect/encoding/Ndjson.encodeSchema` | unstable | `effect/src/encoding/Ndjson.ts:158` | — |
| `effect/encoding/Ndjson.encodeSchemaString` | unstable | `effect/src/encoding/Ndjson.ts:183` | — |
| `effect/encoding/Ndjson.encodeString` | unstable | `effect/src/encoding/Ndjson.ts:104` | — |
| `effect/encoding/SchemaBinary.decode` | unstable | `effect/src/encoding/SchemaBinary.ts:737` | — |
| `effect/encoding/SchemaBinary.duplex` | unstable | `effect/src/encoding/SchemaBinary.ts:846` | — |
| `effect/encoding/SchemaBinary.encode` | unstable | `effect/src/encoding/SchemaBinary.ts:679` | — |
| `effect/encoding/SchemaBinary.encoder` | unstable | `effect/src/encoding/SchemaBinary.ts:413` | — |
| `effect/encoding/SchemaBinary.parser` | unstable | `effect/src/encoding/SchemaBinary.ts:343` | — |
| `effect/encoding/SchemaBinary.toCodec` | unstable | `effect/src/encoding/SchemaBinary.ts:130` | — |
| `effect/encoding/Sse.decode` | unstable | `effect/src/encoding/Sse.ts:118` | — |
| `effect/encoding/Sse.decodeDataSchema` | unstable | `effect/src/encoding/Sse.ts:237` | — |
| `effect/encoding/Sse.decodeSchema` | unstable | `effect/src/encoding/Sse.ts:198` | — |
| `effect/encoding/Sse.encode` | unstable | `effect/src/encoding/Sse.ts:452` | — |
| `effect/encoding/Sse.encodeSchema` | unstable | `effect/src/encoding/Sse.ts:487` | — |
| `effect/encoding/Sse.encoder` | unstable | `effect/src/encoding/Sse.ts:680` | — |
| `effect/encoding/Sse.makeParser` | unstable | `effect/src/encoding/Sse.ts:279` | — |
| `effect/encoding/Tar.decode` | unstable | `effect/src/encoding/Tar.ts:353` | — |
| `effect/encoding/Tar.encode` | unstable | `effect/src/encoding/Tar.ts:458` | — |
| `effect/encoding/Toml.parse` | unstable | `effect/src/encoding/Toml.ts:568` | — |
| `effect/encoding/Xml.decode` | experimental | `effect/src/encoding/Xml.ts:515` | — |
| `effect/encoding/Xml.decodeString` | experimental | `effect/src/encoding/Xml.ts:478` | — |
| `effect/encoding/Xml.encode` | experimental | `effect/src/encoding/Xml.ts:807` | — |
| `effect/encoding/Xml.encodeString` | experimental | `effect/src/encoding/Xml.ts:780` | — |
| `effect/encoding/Yaml.parse` | unstable | `effect/src/encoding/Yaml.ts:1537` | yaml#parse |
| `effect/encoding/Yaml.parseAll` | unstable | `effect/src/encoding/Yaml.ts:1572` | — |
| `effect/encoding/Yaml.stringify` | unstable | `effect/src/encoding/Yaml.ts:1933` | yaml#stringify |
| `effect/encoding/Yaml.stringifyAll` | unstable | `effect/src/encoding/Yaml.ts:1961` | — |
| `effect/encoding/Zip.decode` | experimental | `effect/src/encoding/Zip.ts:394` | — |
| `effect/encoding/Zip.encode` | experimental | `effect/src/encoding/Zip.ts:526` | — |

## Bidirectional transformations

37 APIs, 37 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/SchemaTransformation.bigDecimalFromString` | stable | `effect/src/SchemaTransformation.ts:1717` | — |
| `effect/SchemaTransformation.bigintFromString` | stable | `effect/src/SchemaTransformation.ts:1043` | — |
| `effect/SchemaTransformation.byteSizeFromBigInt` | unstable | `effect/src/SchemaTransformation.ts:1294` | — |
| `effect/SchemaTransformation.byteSizeFromNumber` | unstable | `effect/src/SchemaTransformation.ts:1317` | — |
| `effect/SchemaTransformation.byteSizeFromString` | unstable | `effect/src/SchemaTransformation.ts:1271` | — |
| `effect/SchemaTransformation.capitalize` | stable | `effect/src/SchemaTransformation.ts:757` | — |
| `effect/SchemaTransformation.dateFromMillis` | stable | `effect/src/SchemaTransformation.ts:1122` | — |
| `effect/SchemaTransformation.dateFromString` | stable | `effect/src/SchemaTransformation.ts:1080` | — |
| `effect/SchemaTransformation.dateTimeUtcFromString` | stable | `effect/src/SchemaTransformation.ts:2181` | — |
| `effect/SchemaTransformation.dateTimeZonedFromString` | stable | `effect/src/SchemaTransformation.ts:2222` | — |
| `effect/SchemaTransformation.durationFromMillis` | stable | `effect/src/SchemaTransformation.ts:1259` | — |
| `effect/SchemaTransformation.durationFromNanos` | stable | `effect/src/SchemaTransformation.ts:1212` | — |
| `effect/SchemaTransformation.durationFromString` | stable | `effect/src/SchemaTransformation.ts:1161` | — |
| `effect/SchemaTransformation.fromFormData` | stable | `effect/src/SchemaTransformation.ts:2005` | — |
| `effect/SchemaTransformation.fromJsonString` | stable | `effect/src/SchemaTransformation.ts:1956` | — |
| `effect/SchemaTransformation.fromURLSearchParams` | stable | `effect/src/SchemaTransformation.ts:2043` | — |
| `effect/SchemaTransformation.numberFromString` | stable | `effect/src/SchemaTransformation.ts:1005` | — |
| `effect/SchemaTransformation.optionFromNullOr` | stable | `effect/src/SchemaTransformation.ts:1459` | — |
| `effect/SchemaTransformation.optionFromNullishOr` | stable | `effect/src/SchemaTransformation.ts:1547` | — |
| `effect/SchemaTransformation.optionFromOptional` | stable | `effect/src/SchemaTransformation.ts:1645` | — |
| `effect/SchemaTransformation.optionFromOptionalKey` | stable | `effect/src/SchemaTransformation.ts:1598` | — |
| `effect/SchemaTransformation.optionFromUndefinedOr` | stable | `effect/src/SchemaTransformation.ts:1502` | — |
| `effect/SchemaTransformation.snakeToCamel` | stable | `effect/src/SchemaTransformation.ts:640` | — |
| `effect/SchemaTransformation.splitKeyValue` | stable | `effect/src/SchemaTransformation.ts:843` | — |
| `effect/SchemaTransformation.stringFromBase64String` | stable | `effect/src/SchemaTransformation.ts:1805` | — |
| `effect/SchemaTransformation.stringFromBase64UrlString` | stable | `effect/src/SchemaTransformation.ts:1841` | — |
| `effect/SchemaTransformation.stringFromHexString` | stable | `effect/src/SchemaTransformation.ts:1877` | — |
| `effect/SchemaTransformation.stringFromUriComponent` | stable | `effect/src/SchemaTransformation.ts:1916` | — |
| `effect/SchemaTransformation.timeZoneFromString` | stable | `effect/src/SchemaTransformation.ts:2139` | — |
| `effect/SchemaTransformation.timeZoneNamedFromString` | stable | `effect/src/SchemaTransformation.ts:2097` | — |
| `effect/SchemaTransformation.timeZoneOffsetFromNumber` | stable | `effect/src/SchemaTransformation.ts:2069` | — |
| `effect/SchemaTransformation.toLowerCase` | stable | `effect/src/SchemaTransformation.ts:679` | — |
| `effect/SchemaTransformation.toUpperCase` | stable | `effect/src/SchemaTransformation.ts:718` | — |
| `effect/SchemaTransformation.trim` | stable | `effect/src/SchemaTransformation.ts:597` | — |
| `effect/SchemaTransformation.uint8ArrayFromBase64String` | stable | `effect/src/SchemaTransformation.ts:1768` | — |
| `effect/SchemaTransformation.uncapitalize` | stable | `effect/src/SchemaTransformation.ts:796` | — |
| `effect/SchemaTransformation.urlFromString` | stable | `effect/src/SchemaTransformation.ts:1684` | — |

## One-way getters

33 APIs, 33 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/SchemaGetter.BigInt` | stable | `effect/src/SchemaGetter.ts:1178` | — |
| `effect/SchemaGetter.Boolean` | stable | `effect/src/SchemaGetter.ts:1147` | — |
| `effect/SchemaGetter.Date` | stable | `effect/src/SchemaGetter.ts:1223` | — |
| `effect/SchemaGetter.Number` | stable | `effect/src/SchemaGetter.ts:1118` | — |
| `effect/SchemaGetter.String` | stable | `effect/src/SchemaGetter.ts:1086` | — |
| `effect/SchemaGetter.camelToSnake` | stable | `effect/src/SchemaGetter.ts:1347` | — |
| `effect/SchemaGetter.capitalize` | stable | `effect/src/SchemaGetter.ts:1271` | — |
| `effect/SchemaGetter.dateTimeUtcFromInput` | stable | `effect/src/SchemaGetter.ts:2109` | — |
| `effect/SchemaGetter.decodeBase64` | stable | `effect/src/SchemaGetter.ts:1793` | — |
| `effect/SchemaGetter.decodeBase64String` | stable | `effect/src/SchemaGetter.ts:1831` | — |
| `effect/SchemaGetter.decodeBase64Url` | stable | `effect/src/SchemaGetter.ts:1871` | — |
| `effect/SchemaGetter.decodeBase64UrlString` | stable | `effect/src/SchemaGetter.ts:1911` | — |
| `effect/SchemaGetter.decodeFormData` | stable | `effect/src/SchemaGetter.ts:2155` | — |
| `effect/SchemaGetter.decodeHex` | stable | `effect/src/SchemaGetter.ts:1951` | — |
| `effect/SchemaGetter.decodeHexString` | stable | `effect/src/SchemaGetter.ts:1991` | — |
| `effect/SchemaGetter.decodeURLSearchParams` | stable | `effect/src/SchemaGetter.ts:2241` | — |
| `effect/SchemaGetter.decodeUriComponent` | stable | `effect/src/SchemaGetter.ts:2058` | — |
| `effect/SchemaGetter.encodeBase64` | stable | `effect/src/SchemaGetter.ts:1704` | — |
| `effect/SchemaGetter.encodeBase64Url` | stable | `effect/src/SchemaGetter.ts:1734` | — |
| `effect/SchemaGetter.encodeFormData` | stable | `effect/src/SchemaGetter.ts:2195` | — |
| `effect/SchemaGetter.encodeHex` | stable | `effect/src/SchemaGetter.ts:1765` | — |
| `effect/SchemaGetter.encodeURLSearchParams` | stable | `effect/src/SchemaGetter.ts:2278` | — |
| `effect/SchemaGetter.encodeUriComponent` | stable | `effect/src/SchemaGetter.ts:2031` | — |
| `effect/SchemaGetter.joinKeyValue` | stable | `effect/src/SchemaGetter.ts:1624` | — |
| `effect/SchemaGetter.parseJson` | stable | `effect/src/SchemaGetter.ts:1440` | — |
| `effect/SchemaGetter.snakeToCamel` | stable | `effect/src/SchemaGetter.ts:1321` | — |
| `effect/SchemaGetter.split` | stable | `effect/src/SchemaGetter.ts:1664` | — |
| `effect/SchemaGetter.splitKeyValue` | stable | `effect/src/SchemaGetter.ts:1560` | — |
| `effect/SchemaGetter.stringifyJson` | stable | `effect/src/SchemaGetter.ts:1505` | — |
| `effect/SchemaGetter.toLowerCase` | stable | `effect/src/SchemaGetter.ts:1373` | — |
| `effect/SchemaGetter.toUpperCase` | stable | `effect/src/SchemaGetter.ts:1399` | — |
| `effect/SchemaGetter.trim` | stable | `effect/src/SchemaGetter.ts:1247` | — |
| `effect/SchemaGetter.uncapitalize` | stable | `effect/src/SchemaGetter.ts:1295` | — |

## Streaming text

4 APIs, 2 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/Channel.decodeText` | stable | `effect/src/Channel.ts:9261` | — |
| `effect/Channel.encodeText` | stable | `effect/src/Channel.ts:9299` | — |
| `effect/Stream.decodeText` | stable | `effect/src/Stream.ts:16989` | string_decoder, TextDecoderStream |
| `effect/Stream.encodeText` | stable | `effect/src/Stream.ts:17035` | TextEncoderStream |

## Text helpers

18 APIs, 13 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/String.camelCase` | stable | `effect/src/String.ts:2533` | — |
| `effect/String.camelToSnake` | stable | `effect/src/String.ts:2239` | — |
| `effect/String.configCase` | stable | `effect/src/String.ts:2584` | — |
| `effect/String.constantCase` | stable | `effect/src/String.ts:2557` | — |
| `effect/String.kebabCase` | stable | `effect/src/String.ts:2605` | — |
| `effect/String.kebabToSnake` | stable | `effect/src/String.ts:2276` | — |
| `effect/String.noCase` | stable | `effect/src/String.ts:2362` | — |
| `effect/String.normalize` | stable | `effect/src/String.ts:1496` | String.normalize |
| `effect/String.pascalCase` | stable | `effect/src/String.ts:2505` | — |
| `effect/String.pascalToSnake` | stable | `effect/src/String.ts:2257` | — |
| `effect/String.snakeCase` | stable | `effect/src/String.ts:2625` | — |
| `effect/String.snakeToCamel` | stable | `effect/src/String.ts:2165` | — |
| `effect/String.snakeToKebab` | stable | `effect/src/String.ts:2221` | — |
| `effect/String.snakeToPascal` | stable | `effect/src/String.ts:2196` | — |
| `effect/String.toLocaleLowerCase` | stable | `effect/src/String.ts:1831` | String.toLocaleLowerCase |
| `effect/String.toLocaleUpperCase` | stable | `effect/src/String.ts:1850` | String.toLocaleUpperCase |
| `effect/String.toLowerCase` | stable | `effect/src/String.ts:232` | String.toLowerCase |
| `effect/String.toUpperCase` | stable | `effect/src/String.ts:214` | String.toUpperCase |

## HTTP helpers

11 APIs, 11 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/http/Cookies.parseHeader` | unstable | `effect/src/http/Cookies.ts:1422` | — |
| `effect/http/Cookies.toRecord` | unstable | `effect/src/http/Cookies.ts:1124` | — |
| `effect/http/Headers.formatHttpDate` | unstable | `effect/src/http/Headers.ts:897` | — |
| `effect/http/Headers.formatLink` | unstable | `effect/src/http/Headers.ts:1261` | — |
| `effect/http/Headers.formatRetryAfter` | unstable | `effect/src/http/Headers.ts:1027` | — |
| `effect/http/Headers.parseHttpDate` | unstable | `effect/src/http/Headers.ts:882` | — |
| `effect/http/Headers.parseLink` | unstable | `effect/src/http/Headers.ts:1130` | — |
| `effect/http/Headers.parseRetryAfter` | unstable | `effect/src/http/Headers.ts:998` | — |
| `effect/http/UrlParams.toReadonlyRecord` | unstable | `effect/src/http/UrlParams.ts:715` | — |
| `effect/http/UrlParams.toRecord` | unstable | `effect/src/http/UrlParams.ts:685` | — |
| `effect/http/UrlParams.toString` | unstable | `effect/src/http/UrlParams.ts:659` | — |

## JSON Pointer

4 APIs, 4 without an exact mapping.

| API | Stability | Source | Existing catalog keys |
| --- | --- | --- | --- |
| `effect/JsonPointer.escapeToken` | stable | `effect/src/JsonPointer.ts:44` | — |
| `effect/JsonPointer.formatUriFragment` | stable | `effect/src/JsonPointer.ts:173` | — |
| `effect/JsonPointer.parseUriFragment` | stable | `effect/src/JsonPointer.ts:139` | — |
| `effect/JsonPointer.unescapeToken` | stable | `effect/src/JsonPointer.ts:81` | — |
