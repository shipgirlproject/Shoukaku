import { clearTimeout, setTimeout } from "node:timers";
import { Versions } from "../Constants.js";
import type { NodeOption } from "../Shoukaku.js";
import { fnOrVal, t, validatePluginRequirement } from "../Utils.js";
import type { FnOrVal, HintedString, PluginRequirement, TField, TReturnType } from "../Utils.js";
import type { FilterOptions } from "../guild/Player.js";
import type { Node, NodeInfo, NodeInfoPlugin, Stats } from "./Node.js";

/**
 * Severity of a Lavalink exception
 * @see https://lavalink.dev/api/websocket.html#severity
 */
export type Severity = "common" | "fault" | "suspicious";

/**
 * Type of resource loaded / status code
 * @see https://lavalink.dev/api/rest.html#load-result-type
 */
export enum LoadType {
	EMPTY = "empty",
	ERROR = "error",
	PLAYLIST = "playlist",
	SEARCH = "search",
	TRACK = "track",
}


/**
 * Represents a Lavalink track
 * @see https://lavalink.dev/api/rest.html#track
 */
export interface Track {
	/**
     * Base64 encoded track data
     */
	encoded: string;
	/**
     * Track information
     * @see https://lavalink.dev/api/rest.html#track-info
     */
	info: {
		/**
         * Track artwork url
         */
		artworkUrl?: string;
		/**
         * Track author
         */
		author: string;
		/**
         * Track identifier
         */
		identifier: string;
		/**
         * Whether the track is seekable
         */
		isSeekable: boolean;
		/**
         * Whether the track is a (live)stream
         */
		isStream: boolean;
		/**
         * Track ISRC
         * @see https://en.wikipedia.org/wiki/International_Standard_Recording_Code
         */
		isrc?: string;
		/**
         * Track length in milliseconds
         */
		length: number;
		/**
         * Track position in milliseconds
         */
		position: number;
		/**
         * Track source name
         */
		sourceName: string;
		/**
         * Track title
         */
		title: string;
		/**
         * Track uri
         */
		uri?: string;
	};
	/**
     * Additional track info provided by plugins
     */
	pluginInfo: unknown;
}

/**
 * Represents a Lavalink playlist
 * @see https://lavalink.dev/api/rest.html#playlist-result-data
 */
export interface Playlist {
	/**
     * Base64 encoded playlist data
     */
	encoded: string;
	/**
     * Playlist information
     * @see https://lavalink.dev/api/rest.html#playlist-info
     */
	info: {
		/**
         * Name of the playlist
         */
		name: string;
		/**
         * The selected track of the playlist (-1 if no track is selected)
         */
		selectedTrack: number;
	};
	/**
     * Additional playlist info provided by plugins
     */
	pluginInfo: unknown;
	/**
     * Tracks in the playlist
     */
	tracks: Track[];
}

/**
 * Represents a Lavalink exception
 */
export interface Exception {
	/**
     * Cause of the exception
     */
	cause: string;
	/**
     * Message of the exception
     */
	message: string;
	/**
     * Severity of the exception
     * @see https://lavalink.dev/api/websocket.html#severity
     */
	severity: Severity;
}

/**
 * Track loading result when a track has been resolved
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export interface TrackResult {
	/**
     * Track object with loaded track
     */
	data: Track;
	loadType: LoadType.TRACK;
}

/**
 * Track loading result when a playlist has been resolved
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export interface PlaylistResult {
	/**
     * Playlist object with loaded playlist
     */
	data: Playlist;
	loadType: LoadType.PLAYLIST;
}

/**
 * Track loading result when a search query has been resolved
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export interface SearchResult {
	/**
     * Array of Track objects from the search result
     */
	data: Track[];
	loadType: LoadType.SEARCH;
}

/**
 * Track loading result when there is no result
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export interface EmptyResult {
	/**
     * Empty object
     */
	data: Record<string, never>;
	loadType: LoadType.EMPTY;
}

/**
 * Track loading result when an error has occured
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export interface ErrorResult {
	/**
     * Exception object describing the error
     */
	data: Exception;
	loadType: LoadType.ERROR;
}

/**
 * All possible responses on the track loading endpoint
 * @see https://lavalink.dev/api/rest.html#track-loading-result
 */
export type LavalinkResponse = EmptyResult | ErrorResult | PlaylistResult | SearchResult | TrackResult;

/**
 * Failing IP Address
 * @see https://lavalink.dev/api/rest#failing-address-object
 */
export interface Address {
	/**
     * Failing IP address
     */
	address: string;
	/**
     * Time when the IP address failed as a pretty string
     * @see https://docs.oracle.com/javase/8/docs/api/java/util/Date.html#toString--
     */
	failingTime: string;
	/**
     * UNIX timestamp when the IP address failed
     */
	failingTimestamp: number;
}

export interface RoutePlanner {
	/**
	 * Type of route planner
	 * @see https://lavalink.dev/api/rest.html#route-planner-types
	 */
	class:
		| "BalancingIpRoutePlanner"
		| "NanoIpRoutePlanner"
		| "RotatingIpRoutePlanner"
		| "RotatingNanoIpRoutePlanner"
		| null;
	/**
     * Information about the route planner
     * @see https://lavalink.dev/api/rest.html#details-object
     */
	details: {
		/**
         * The information in which /64 block IPs are chosen, this number increases on each ban
         */
		blockIndex: string;
		/**
         * Current IP address being used
         */
		currentAddress: string;
		/**
         * Current offset in the IP block
         */
		currentAddressIndex: string;
		/**
         * Array of failing IP addresses
         * @see https://lavalink.dev/api/rest#failing-address-object
         */
		failingAddresses: Address[];
		/**
         * IP block being used
         * @see https://lavalink.dev/api/rest#ip-block-object
         */
		ipBlock: {
			/**
             * Number of IPs in block
             */
			size: string;
			/**
             * Type of IP block
             * @see https://lavalink.dev/api/rest#ip-block-type
             */
			type: string;
		};
		/**
         * Current offset in the IP block
         */
		ipIndex: string;
		/**
         * Number of IP rotations
         */
		rotateIndex: string;
	} | null;
}

export interface LavalinkPlayerVoice {
	/**
	 * Discord voice channel id
	 */
	channelId?: string;
	// TODO: this value is not present in docs
	connected?: boolean;
	/**
	 * Discord voice endpoint to connect to
	 */
	endpoint: string;
	// TODO: this value is not present in docs
	ping?: number;
	/**
	 * Discord voice session id to authenticate with
	 */
	sessionId: string;
	/**
	 * Discord voice token to authenticate with
	 */
	token: string;
}

/**
 * Voice state of player
 * @see https://lavalink.dev/api/rest.html#voice-state
 */
export type LavalinkPlayerVoiceOptions = Required<Omit<LavalinkPlayerVoice, "connected" | "ping">>;

/**
 * Represents a Lavalink player
 * @see https://lavalink.dev/api/rest.html#player
 */
export interface LavalinkPlayer {
	/**
     * Filters used by the player
     */
	filters: FilterOptions;
	/**
     * Guild id of the player
     */
	guildId: string;
	/**
     * Whether the player is paused
     */
	paused: boolean;
	/**
     * Currently playing track
     */
	track?: Track;
	/**
     * Voice state of the player
     */
	voice: LavalinkPlayerVoice;
	/**
     * Volume of the player, range 0-1000, in percentage
     */
	volume: number;
}

export interface UpdatePlayerTrackOptions {
	/**
     * Base64 encoded track to play, `null` stops the current track
     */
	encoded?: string | null;
	/**
     * Identifier of the track to play
     */
	identifier?: string;
	/**
     * Additional track data to be sent back in the track object
     * @see https://lavalink.dev/api/rest#track
     */
	userData?: unknown;
}

/**
 * Options for updating/creating the player's track
 * @see https://lavalink.dev/api/rest.html#update-player-track
 */
export interface UpdatePlayerOptions {
	/**
     * The track end time in milliseconds (must be > 0). null resets this if it was set previously
     */
	endTime?: number;
	/**
     * The new filters to apply, this will override all previously applied filters
     */
	filters?: FilterOptions;
	/**
     * Whether the player is paused
     */
	paused?: boolean;
	/**
     * Track position in milliseconds
     */
	position?: number;
	/**
     * Specification for a new track to load, as well as user data to set
     */
	track?: UpdatePlayerTrackOptions;
	/**
     * Information required for connecting to Discord
     */
	voice?: LavalinkPlayerVoiceOptions;
	/**
     * The player volume, in percentage, from 0 to 1000
     */
	volume?: number;
}

/**
 * Options for updating/creating the player for a guild
 */
export interface UpdatePlayerInfo {
	/**
     * Discord guild id
     */
	guildId: string;
	/**
     * Whether to replace the current track with the new track, defaults to false
     */
	noReplace?: boolean;
	/**
     * Options for updating/creating the player
     */
	playerOptions: UpdatePlayerOptions;
}

/**
 * Session information
 * @see https://lavalink.dev/api/rest.html#update-session
 */
export interface SessionInfo {
	resumingKey?: string;
	/**
     * The timeout in seconds (default is 60s)
     */
	timeout: number;
}

interface FetchOptions {
	endpoint: string;
	options: {
		[key: string]: unknown;
		body?: Record<string, unknown>;
		headers?: Record<string, string>;
		method?: string;
		params?: Record<string, string>;
	};
}

interface FinalFetchOptions {
	body?: string;
	headers: Record<string, string>;
	method: string;
	signal: AbortSignal;
}

export class RestError extends Error {
	public timestamp: number;

	public status: number;

	public error: string;

	public trace?: string;

	public path: string;

	public constructor({ timestamp, status, error, trace, message, path }: LavalinkRestError) {
		super(`Rest request failed with response code: ${status}${message ? ` | message: ${message}` : ""}`);
		this.name = "RestError";
		this.timestamp = timestamp;
		this.status = status;
		this.error = error;
		this.trace = trace;
		this.message = message;
		this.path = path;
		Object.setPrototypeOf(this, new.target.prototype);
	}
}

export class DeserializationError extends Error {
	public constructor(cause: unknown) {
		super("Failed to deserialize Lavalink response: invalid JSON", { cause });
		this.name = "DeserializationError";
		Object.setPrototypeOf(this, new.target.prototype);
	}
}

/**
 * Inject headers and params globally to a RestClient instance
 */
export interface RestMiddleware {
	readonly headers?: RestEndpoint["headers"];
	readonly params?: RestEndpoint["params"];
}

/**
 * Routes should implement this interface to use with fetch function
 *
 * Properties can be a value, or a function that returns a value to access `this`
 *
 * @example
 * Example with [LavaSearch](https://github.com/topi314/LavaSearch) `/loadsearch` endpoint
 * ```
 *	export class LoadSearchEndpoint implements RestEndpoint {
 *		constructor(public readonly query: string, public readonly types: string) {}
 *
 *		public readonly pluginRequired = {
 *			name: 'lavasearch-plugin',
 *			version: '^1.0.0'
 *		};
 *
 *		public readonly endpoint = '/loadsearch';
 *		public readonly params = () => ({ query: this.query, types: this.types });
 *
 *		public readonly T = t<{
 *			tracks?: Track[];
 *			albums?: Playlist[];
 *			artists?: Playlist[];
 *			playlists?: Playlist[];
 *			texts?: {
 *				text: string;
 *				plugin: Record<string, unknown>;
 *			};
 *			plugin: Record<string, unknown>;
 *		}>;
 *	}
 * ```
 */
export interface RestEndpoint extends TField {
	/**
	 * JSON body to send with
	 */
	readonly body?: FnOrVal<Record<string, unknown> | undefined>;
	/**
	 * Lavalink endpoint
	 */
	readonly endpoint: FnOrVal<string>;
	/**
	 * HTTP request headers
	 */
	readonly headers?: FnOrVal<Record<string, string> | undefined>;
	/**
	 * HTTP request method, `GET` by default
	 */
	readonly method?: HintedString<"DELETE" | "GET" | "PATCH" | "POST" | "PUT">;
	/**
	 * URL params
	 */
	readonly params?: FnOrVal<Record<string, string> | undefined>;
	/**
	 * Plugin required by endpoint
	 */
	readonly pluginRequired?: PluginRequirement;
}

export class NoopMiddleware implements RestMiddleware {}

export class ResolveEndpoint implements RestEndpoint {
	public constructor(public readonly identifier: string) {}

	public readonly endpoint = "/loadtracks";

	public readonly params = () => ({ identifier: this.identifier });

	public readonly T = t<LavalinkResponse>;
}

export class DecodeEndpoint implements RestEndpoint {
	public constructor(public readonly track: string) {}

	public readonly endpoint = "/decodetrack";

	public readonly params = () => ({ track: this.track });

	public readonly T = t<Track>;
}

export class GetPlayersEndpoint implements RestEndpoint {
	public constructor(public readonly sessionId: string) {}

	public readonly endpoint = () => `/sessions/${this.sessionId}/players`;

	public readonly T = t<LavalinkPlayer[]>;
}

export class GetPlayerEndpoint implements RestEndpoint {
	public constructor(
		public readonly sessionId: string,
		public readonly guildId: string,
	) {}

	public readonly endpoint = () => `/sessions/${this.sessionId}/players/${this.guildId}`;

	public readonly T = t<LavalinkPlayer>;
}

export class UpdatePlayerEndpoint implements RestEndpoint {
	public constructor(
		public readonly sessionId: string,
		public readonly data: UpdatePlayerInfo,
	) {}

	public readonly endpoint = () => `/sessions/${this.sessionId}/players/${this.data.guildId}`;

	public readonly method = "PATCH";

	public readonly params = () => ({ noReplace: this.data.noReplace?.toString() ?? "false" });

	public readonly headers = { "Content-Type": "application/json" };

	public readonly body = () => this.data.playerOptions as Record<string, unknown>;

	public readonly T = t<LavalinkPlayer>;
}

export class DestroyPlayerEndpoint implements RestEndpoint {
	public constructor(
		public readonly sessionId: string,
		public readonly guildId: string,
	) {}

	public readonly endpoint = () => `/sessions/${this.sessionId}/players/${this.guildId}`;

	public readonly method = "DELETE";

	// oxlint-disable-next-line typescript/no-invalid-void-type
	public readonly T = t<void>;
}

export class UpdateSessionEndpoint implements RestEndpoint {
	public constructor(
		public readonly sessionId: string,
		public readonly resuming?: boolean,
		public readonly timeout?: number,
	) {}

	public readonly endpoint = () => `/sessions/${this.sessionId}`;

	public readonly method = "PATCH";

	public readonly headers = { "Content-Type": "application/json" };

	public readonly body = () => ({ resuming: this.resuming, timeout: this.timeout });

	public readonly T = t<SessionInfo>;
}

export class StatsEndpoint implements RestEndpoint {
	public readonly endpoint = "/stats";

	public readonly T = t<Stats>;
}

export class RoutePlannerStatusEndpoint implements RestEndpoint {
	public readonly endpoint = "/routeplanner/status";

	public readonly T = t<RoutePlanner>;
}

export class UnmarkFailedAddressEndpoint implements RestEndpoint {
	public constructor(public readonly address: string) {}

	public readonly endpoint = "/routeplanner/free/address";

	public readonly method = "POST";

	public readonly headers = { "Content-Type": "application/json" };

	public readonly body = () => ({ address: this.address });

	// oxlint-disable-next-line typescript/no-invalid-void-type
	public readonly T = t<void>;
}

export class LavalinkInfoEndpoint implements RestEndpoint {
	public readonly endpoint = "/info";

	public readonly headers = { "Content-Type": "application/json" };

	public readonly T = t<NodeInfo>;
}

/**
 * Exendable generic REST client to make requests to Lavalink
 */
export class RestClient<TMiddleware extends RestMiddleware = NoopMiddleware> {
	/**
	 * @param auth - Credentials to access Lavalnk
	 * @param userAgent - User Agent to use when making requests to Lavalink
	 * @param baseUrl - URL of Lavalink
	 * @param restTimeout - Time to wait for a response from the Lavalink REST API before giving up
	 * @param nodePlugins - Plugins available on this node
	 * @param middleware - Inject headers and params globally, see {@link RestMiddleware}
	 */
	public constructor(
		protected readonly auth: string,
		protected readonly userAgent: string,
		protected readonly baseUrl: string,
		protected readonly restTimeout: number,
		protected nodePlugins: NodeInfoPlugin[] | null = null,
		protected readonly middleware: TMiddleware = new NoopMiddleware() as TMiddleware,
	) {}

	/**
	 * Get a list of plugins available on this node, you should use {@link Rest#getLavalinkInfo} instead
	 *
	 * @returns A list of plugins
	 * @internal
	 */
	public async _getNodePlugins() {
		if (!this.nodePlugins) {
			const info = await this.fetch(new LavalinkInfoEndpoint());
			this.nodePlugins = info?.plugins ?? [];
		}

		return this.nodePlugins;
	}

	/**
	 * Fetch data from endpoint based on config {@link RestEndpoint} and middleware
	 *
	 * @param endpoint - Endpoint config (see {@link RestEndpoint})
	 * @returns Response as specified by endpoint's `TResponse` function
	 * @throws {@link RestError} from Lavalink error response
	 * @throws {@link DeserializationError} when parsing response as JSON fails
	 * @throws {@link PluginError} when plugin required by endpoint is not satisfied by plugins on this node
	 */
	public async fetch<TEndpoint extends RestEndpoint, TResponse = TReturnType<TEndpoint>>(
		endpoint: TEndpoint,
	): Promise<TResponse | undefined> {
		const path = fnOrVal(endpoint.endpoint)!;

		// TODO: should we cache the plugin check somehow?
		if (endpoint.pluginRequired) {
			validatePluginRequirement(`endpoint ${path}`, endpoint.pluginRequired, await this._getNodePlugins());
		}

		const headers = {
			Authorization: this.auth,
			"User-Agent": this.userAgent,
			...fnOrVal(this.middleware.headers),
			...fnOrVal(endpoint.headers),
		};

		const url = new URL(`${this.baseUrl}${path}`);

		const searchParams = {
			...fnOrVal(this.middleware.params),
			...fnOrVal(endpoint.params),
		};

		url.search = new URLSearchParams(searchParams).toString();

		const abortController = new AbortController();
		const timeout = setTimeout(() => abortController.abort(), this.restTimeout * 1_000);

		const method = endpoint.method?.toUpperCase() ?? "GET";

		const finalFetchOptions: FinalFetchOptions = {
			method,
			headers,
			signal: abortController.signal,
		};

		const body = fnOrVal(endpoint.body);

		if (!["GET", "HEAD"].includes(method) && body) {
			finalFetchOptions.body = JSON.stringify(body);
		}

		let request: Response;
		try {
			request = await fetch(url.toString(), finalFetchOptions);
		} catch (error) {
			if (error instanceof Error) {
				// some rejections (DOMException from aborts) expose `message` as a getter only
				const suffix = ` (${method} ${this.baseUrl}${path})`;
				try {
					error.message += suffix;
				} catch {
					Object.defineProperty(error, "message", {
						value: error.message + suffix,
						configurable: true,
						enumerable: false,
						writable: true,
					});
				}
			}
			throw error;
		} finally {
			clearTimeout(timeout);
		}

		if (!request.ok) {
			const response = (await request.json().catch(() => null)) as LavalinkRestError | null;

			throw new RestError(
				response ?? {
					timestamp: Date.now(),
					status: request.status,
					error: "Unknown Error",
					message: "Unexpected error response from Lavalink server",
					path,
				},
			);
		}

		const text = await request.text().catch(() => "");

		if (!text) {
			return undefined;
		}

		try {
			return JSON.parse(text) as TResponse;
		} catch (error) {
			throw new DeserializationError(error);
		}
	}
}

/**
 * Wrapper around Lavalink REST API
 */
export class Rest {
	/**
	 * Node that initialized this instance
	 */
	protected readonly node: Node;

	/**
	 * URL of Lavalink
	 */
	protected readonly url: string;

	/**
	 * Credentials to access Lavalink
	 */
	protected readonly auth: string;

	/**
	 * Client to make request to Lavalink
	 */
	public readonly client: RestClient;

	/**
	 * @param node - An instance of Node
	 * @param options - The options to initialize this rest class, see {@link NodeOption}
	 */
	public constructor(node: Node, options: NodeOption) {
		this.node = node;
		this.url = `${options.secure ? "https" : "http"}://${options.url}/v${Versions.REST_VERSION}`;
		this.auth = options.auth;
		this.client = new RestClient(
			this.auth,
			this.node.manager.options.userAgent,
			this.url,
			this.node.manager.options.restTimeout,
			// TODO: figure out if this is ever populated since Node#info is never reassigned from null
			this.node.info?.plugins,
		);
	}

	protected get sessionId(): string {
		return this.node.sessionId!;
	}

	/**
	 * Resolve a track
	 *
	 * @param identifier - Track ID
	 * @returns A promise that resolves to a Lavalink response
	 */
	public async resolve(identifier: string): Promise<LavalinkResponse | undefined> {
		return this.client.fetch(new ResolveEndpoint(identifier));
	}

	/**
	 * Decode a track
	 *
	 * @param track - Encoded track
	 * @returns Promise that resolves to a track
	 */
	public async decode(track: string): Promise<Track | undefined> {
		return this.client.fetch(new DecodeEndpoint(track));
	}

	/**
	 * Gets all the player with the specified sessionId
	 *
	 * @returns Promise that resolves to an array of Lavalink players
	 */
	public async getPlayers(): Promise<LavalinkPlayer[]> {
		return (await this.client.fetch(new GetPlayersEndpoint(this.sessionId))) ?? [];
	}

	/**
	 * Gets the player with the specified guildId
	 *
	 * @returns Promise that resolves to a Lavalink player
	 */
	public async getPlayer(guildId: string): Promise<LavalinkPlayer | undefined> {
		return this.client.fetch(new GetPlayerEndpoint(this.sessionId, guildId));
	}

	/**
	 * Updates a Lavalink player
	 *
	 * @param data - SessionId from Discord
	 * @returns Promise that resolves to a Lavalink player
	 */
	public async updatePlayer(data: UpdatePlayerInfo): Promise<LavalinkPlayer | undefined> {
		return this.client.fetch(new UpdatePlayerEndpoint(this.sessionId, data));
	}

	/**
	 * Deletes a Lavalink player
	 *
	 * @param guildId - guildId where this player is
	 */
	public async destroyPlayer(guildId: string): Promise<void> {
		return this.client.fetch(new DestroyPlayerEndpoint(this.sessionId, guildId));
	}

	/**
	 * Updates the session with a resume boolean and timeout
	 *
	 * @param resuming - Whether resuming is enabled for this session or not
	 * @param timeout - Timeout to wait for resuming
	 * @returns Promise that resolves to a Lavalink player
	 */
	public async updateSession(resuming?: boolean, timeout?: number): Promise<SessionInfo | undefined> {
		return this.client.fetch(new UpdateSessionEndpoint(this.sessionId, resuming, timeout));
	}

	/**
	 * Gets the status of this node
	 *
	 * @returns Promise that resolves to a node stats response
	 */
	public async stats(): Promise<Stats | undefined> {
		return this.client.fetch(new StatsEndpoint());
	}

	/**
	 * Get routeplanner status from Lavalink
	 *
	 * @returns Promise that resolves to a routeplanner response
	 */
	public async getRoutePlannerStatus(): Promise<RoutePlanner | undefined> {
		return this.client.fetch(new RoutePlannerStatusEndpoint());
	}

	/**
	 * Release blacklisted IP address into pool of IPs
	 *
	 * @param address - IP address
	 */
	public async unmarkFailedAddress(address: string): Promise<void> {
		return this.client.fetch(new UnmarkFailedAddressEndpoint(address));
	}

	/**
	 * Get Lavalink info
	 */
	public async getLavalinkInfo(): Promise<NodeInfo | undefined> {
		return this.client.fetch(new LavalinkInfoEndpoint());
	}

	/**
	 * Make a request to Lavalink
	 *
	 * @throws `RestError` when encountering a Lavalink error response
	 * @deprecated Use this.client.fetch() instead, see {@link RestClient#fetch}
	 * @internal
	 */
	protected async fetch<TResponse = unknown>(fetchOptions: FetchOptions): Promise<TResponse | undefined> {
		const endpoint = new (class implements RestEndpoint {
			public readonly endpoint = fetchOptions.endpoint;

			public readonly method = fetchOptions.options.method;

			public readonly headers = fetchOptions.options.headers;

			public readonly params = fetchOptions.options.params;

			public readonly body = fetchOptions.options.body;

			public readonly T = t<TResponse>;
		})();

		return this.client.fetch<typeof endpoint, TResponse>(endpoint);
	}
}

interface LavalinkRestError {
	error: string;
	message: string;
	path: string;
	status: number;
	timestamp: number;
	trace?: string;
}
