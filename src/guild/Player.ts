import type { OpCodes } from "../Constants.js";
import { State } from "../Constants.js";
import type { PluginRequirement, TField, TReturnType } from "../Utils.js";
import { TypedEventEmitter, validatePluginRequirement } from "../Utils.js";
import type { Node } from "../node/Node.js";
import type { Exception, Track, UpdatePlayerInfo, UpdatePlayerOptions } from "../node/Rest.js";
import type { Connection } from "./Connection.js";

/**
 * Why the track ended
 * @see https://lavalink.dev/api/websocket#track-end-reason
 */
export type TrackEndReason = "cleanup" | "finished" | "loadFailed" | "replaced" | "stopped";
export type PlayOptions = Omit<UpdatePlayerOptions, "filters" | "voice">;
export type ResumeOptions = Omit<UpdatePlayerOptions, "filters" | "track" | "voice">;

/**
 * Type of event dispatched
 * @see https://lavalink.dev/api/websocket#event-types
 */
export enum PlayerEventType {
	/**
	 * Dispatched when a track ends
	 */
	TRACK_END_EVENT = "TrackEndEvent",
	/**
	 * Dispatched when a track throws an exception
	 */
	TRACK_EXCEPTION_EVENT = "TrackExceptionEvent",
	/**
	 * Dispatched when a track starts playing
	 */
	TRACK_START_EVENT = "TrackStartEvent",
	/**
	 * Dispatched when a track gets stuck while playing
	 */
	TRACK_STUCK_EVENT = "TrackStuckEvent",
	/**
	 * Dispatched when the websocket connection to Discord voice servers is closed
	 */
	WEBSOCKET_CLOSED_EVENT = "WebSocketClosedEvent",
}

/**
 * Equalizer configuration for each band
 * @see https://lavalink.dev/api/rest.html#equalizer
 */
export interface Band {
	/**
	 * The band, there are 15 bands (`0`-`14`) that can be changed
	 *
	 * `0` = 25 Hz
	 *
	 * `1` = 40 Hz
	 *
	 * `2` = 63 Hz
	 *
	 * `3` = 100 Hz
	 *
	 * `4` = 160 Hz
	 *
	 * `5` = 250 Hz
	 *
	 * `6` = 400 Hz
	 *
	 * `7` = 630 Hz
	 *
	 * `8` = 1000 Hz
	 *
	 * `9` = 1600 Hz
	 *
	 * `10` = 2500 Hz
	 *
	 * `11` = 4000 Hz
	 *
	 * `12` = 6300 Hz
	 *
	 * `13` = 10000 Hz
	 *
	 * `14` = 16000 Hz
	 */
	band: number;
	/**
	 * Multiplier for each band. Valid values range from `-0.25` to `1.0`,
	 * where `-0.25` means the given band is completely muted,
	 * and `0.25` means it is doubled. It can also chanege volume of output.
	 */
	gain: number;
}

/**
 * Uses equalization to eliminate part of a band, usually targeting vocals
 * @see https://lavalink.dev/api/rest.html#karaoke
 */
export interface KaraokeSettings {
	/**
	 * Filter band (in Hz)
	 */
	filterBand?: number;
	/**
	 * Filter width
	 */
	filterWidth?: number;
	/**
	 * Level, minimum `0` and maximum `1.0` where `0.0` is no effect and `1.0` is full effect
	 */
	level?: number;
	/**
	 * Mono level, minimum `0` and maximum `1.0` where `0.0` is no effect and `1.0` is full effect
	 */
	monoLevel?: number;
}

/**
 * Changes the speed, pitch, and rate
 * @see https://lavalink.dev/api/rest.html#timescale
 */
export interface TimescaleSettings {
	/**
	 * Pitch, minimum `0.0`, default `1.0`
	 */
	pitch?: number;
	/**
	 * Rate, minimum `0.0`, default `1.0`
	 */
	rate?: number;
	/**
	 * Playback speed, minimum `0.0`, default `1.0`
	 */
	speed?: number;
}

/**
 * Controls tremolo or vibrato
 * @see https://lavalink.dev/api/rest.html#tremolo
 * @see https://lavalink.dev/api/rest.html#vibrato
 */
export interface FreqSettings {
	/**
	 * Tremolo/vibrato depth, minimum `0.0`, maximum `1.0`
	 */
	depth?: number;
	/**
	 * Frequency, minimum `0.0` (and maximum `14.0` for vibrato)
	 */
	frequency?: number;
}

/**
 * Rotates the sound around the stereo channels/user headphones (aka Audio Panning)
 * @see https://lavalink.dev/api/rest.html#rotation
 */
export interface RotationSettings {
	/**
	 * Frequency of the audio rotating around the listener in Hz
	 */
	rotationHz?: number;
}

/**
 * Distortion effect
 * @see https://lavalink.dev/api/rest.html#distortion
 * @see https://github.com/lavalink-devs/lavadsp/blob/master/src/main/java/com/github/natanbc/lavadsp/distortion/DistortionConverter.java#L62
 */
export interface DistortionSettings {
	/**
	 * Cosine offset
	 */
	cosOffset?: number;
	/**
	 * Cosine scale (multiplier)
	 */
	cosScale?: number;
	/**
	 * Input offset
	 */
	offset?: number;
	/**
	 * Input scale (multiplier)
	 */
	scale?: number;
	/**
	 * Sine offset
	 */
	sinOffset?: number;
	/**
	 * Sine scale (multiplier)
	 */
	sinScale?: number;
	/**
	 * Tangent offset
	 */
	tanOffset?: number;
	/**
	 * Tangent scale (multiplier)
	 */
	tanScale?: number;
}

/**
 * Mixes both channels (left and right), with a configurable factor
 * on how much each channel affects the other, setting all factors `0.5`
 * means both channels get the same audio
 * @see https://lavalink.dev/api/rest.html#channel-mix
 */
export interface ChannelMixSettings {
	/**
	 * Left to left channel mix factor, minimum `0.0`, maximum `1.0`
	 */
	leftToLeft?: number;
	/**
	 * Left to right channel mix factor, minimum `0.0`, maximum `1.0`
	 */
	leftToRight?: number;
	/**
	 * Right to left channel mix factor, minimum `0.0`, maximum `1.0`
	 */
	rightToLeft?: number;
	/**
	 * Right to right channel mix factor, minimum `0.0`, maximum `1.0`
	 */
	rightToRight?: number;
}

/**
 * Higher frequencies get suppressed, while lower frequencies pass
 * through this filter, thus the name low pass, any smoothing values
 * equal to or less than `1.0` will disable the filter
 * @see https://lavalink.dev/api/rest.html#low-pass
 */
export interface LowPassSettings {
	/**
	 * Smoothing factor, minimum `1.0`, values less than `1.0` disables the filter
	 */
	smoothing?: number;
}

/**
 * Lavalink dispatched an event
 * @see https://lavalink.dev/api/websocket.html#event-op
 */
export interface PlayerEvent {
	/**
	 * Discord guild id
	 */
	guildId: string;
	/**
	 * Type of event
	 */
	op: OpCodes.EVENT;
}

/**
 * Dispatched when a track starts playing
 * @see https://lavalink.dev/api/websocket.html#trackstartevent
 */
export interface TrackStartEvent extends PlayerEvent {
	/**
	 * Track that started playing
	 */
	track: Track;
	type: PlayerEventType.TRACK_START_EVENT;
}

/**
 * Dispatched when a track ends
 * @see https://lavalink.dev/api/websocket.html#trackendevent
 */
export interface TrackEndEvent extends PlayerEvent {
	/**
	 * Why the track ended
	 */
	reason: TrackEndReason;
	/**
	 * Track that ended playing
	 */
	track: Track;
	type: PlayerEventType.TRACK_END_EVENT;
}

/**
 * Dispatched when a track gets stuck while playing
 * @see https://lavalink.dev/api/websocket#trackstuckevent
 */
export interface TrackStuckEvent extends PlayerEvent {
	/**
	 * Threshold in milliseconds that was exceeded
	 */
	thresholdMs: number;
	/**
	 * Track that got stuck
	 */
	track: Track;
	type: PlayerEventType.TRACK_STUCK_EVENT;
}

/**
 * Dispatched when a track throws an exception
 * @see https://lavalink.dev/api/websocket#trackexceptionevent
 */
export interface TrackExceptionEvent extends PlayerEvent {
	/**
	 * The occurred exception
	 */
	exception: Exception;
	/**
	 * The track that threw the exception
	 */
	track: Track;
	type: PlayerEventType.TRACK_EXCEPTION_EVENT;
}

/**
 * Dispatched when an audio WebSocket (to Discord) is closed, this can
 * happen for various reasons (normal and abnormal), e.g. when using
 * an expired voice server update, 4xxx codes are usually bad
 * @see https://lavalink.dev/api/websocket#websocketclosedevent
 * @see https://discord.com/developers/docs/topics/opcodes-and-status-codes#voice-voice-close-event-codes
 */
export interface WebSocketClosedEvent extends PlayerEvent {
	/**
	 * Whether the connection was closed by Discord
	 */
	byRemote: boolean;
	/**
	 * Discord close event code
	 * @see https://discord.com/developers/docs/topics/opcodes-and-status-codes#voice-voice-close-event-codes
	 */
	code: number;
	/**
	 * Why the connection was closed
	 */
	reason: string;
	type: PlayerEventType.WEBSOCKET_CLOSED_EVENT;
}

/**
 * Dispatched by Lavalink at configured interval with the current state of the player
 * @see https://lavalink.dev/api/websocket#player-update-op
 */
export interface PlayerUpdate {
	/**
	 * Guild id of the player
	 */
	guildId: string;
	op: OpCodes.PLAYER_UPDATE;
	/**
	 * State of player
	 */
	state: {
		/**
		 * Whether Lavalink is connected to the voice gateway
		 */
		connected: boolean;
		/**
		 * The ping of the node to the Discord voice server in milliseconds (`-1` if not connected)
		 */
		ping: number;
		/**
		 * The position of the track in milliseconds
		 */
		position: number;
		/**
		 * Unix timestamp in milliseconds
		 */
		time: number;
	};
}

/**
 * Lavalink filters
 * @see https://lavalink.dev/api/rest.html#filters
 */
export interface FilterOptions {
	/**
	 * Mixes both channels (left and right)
	 */
	channelMix?: ChannelMixSettings | null;
	/**
	 * Distorts the audio
	 */
	distortion?: DistortionSettings | null;
	/**
	 * Adjusts 15 different equalizer bands
	 */
	equalizer?: Band[];
	/**
	 * Eliminates part of a band, usually targeting vocals
	 */
	karaoke?: KaraokeSettings | null;
	/**
	 * Filters higher frequencies
	 */
	lowPass?: LowPassSettings | null;
	// TODO: check this, im assuming null unsets everything?
	/**
	 * Filters from plugins, you should probably use {@link PluginFilter}
	 * instead of keeping track of this manually
	 * @see https://lavalink.dev/api/rest.html#plugin-filters
	 */
	pluginFilters?: Record<string, unknown> | null;
	/**
	 * Rotates the audio around the stereo channels/user headphones (aka Audio Panning)
	 */
	rotation?: RotationSettings | null;
	/**
	 * Changes the speed, pitch, and rate
	 */
	timescale?: TimescaleSettings | null;
	/**
	 * Creates a shuddering effect, where the volume quickly oscillates
	 */
	tremolo?: FreqSettings | null;
	/**
	 * Creates a shuddering effect, where the pitch quickly oscillates
	 */
	vibrato?: FreqSettings | null;
	/**
	 * Adjusts the player volume from `0.0` to `5.0`, where `1.0` is `100%`. Values >1.0 may cause clipping
	 */
	volume?: number;
}

// Interfaces are not final, but types are, and therefore has an index signature
// https://stackoverflow.com/a/64970740
// oxlint-disable-next-line typescript/consistent-type-definitions
export type PlayerEvents = {
	/**
	 * Emitted when the current websocket connection is closed
	 *
	 * @eventProperty
	 */
	closed: [reason: WebSocketClosedEvent];
	/**
	 * Emitted when the current playing track ends
	 *
	 * @eventProperty
	 */
	end: [reason: TrackEndEvent];
	/**
	 * Emitted when there is an error caused by the current playing track
	 *
	 * @eventProperty
	 */
	exception: [reason: TrackExceptionEvent];
	/**
	 * Emitted when the library manages to resume the player
	 *
	 * @eventProperty
	 */
	resumed: [player: Player];
	/**
	 * Emitted when a new track starts
	 *
	 * @eventProperty
	 */
	start: [data: TrackStartEvent];
	/**
	 * Emitted when the current playing track gets stuck due to an error
	 *
	 * @eventProperty
	 */
	stuck: [data: TrackStuckEvent];
	/**
	 * Emitted when a playerUpdate even is received from Lavalink
	 *
	 * @eventProperty
	 */
	update: [data: PlayerUpdate];
};

/**
 * Plugin filters should implement this interface to use with {@link Player#setPluginFilter}
 *
 * @example
 * Example with [LavaDSPX](https://github.com/Devoxin/LavaDSPX-Plugin) `high-pass` filter
 * ```
 *	export class LavaDSPXHighPass implements PluginFilter {
 *		public readonly pluginRequired = {
 *			name: 'lavadspx-plugin',
 *			version: '^0.0.5'
 *		};
 *		public readonly name = 'high-pass';
 *		public readonly T = t<{
 *			cutoffFrequency: number;
 *			boostFactor: number;
 *		}>;
 *	}
 * ```
 */
export interface PluginFilter extends TField {
	/**
	 * Name of filter
	 */
	readonly name: string;
	/**
	 * Plugin required by filter
	 */
	readonly pluginRequired?: PluginRequirement;
}

/**
 * Plugin events should implement this interface to use with {@link Player#onPluginEvent}
 *
 * @example
 * Example with [LavaLyrics](https://github.com/topi314/LavaLyrics) `LyricsLineEvent` event
 * ```
 *	export class LyricsLineEvent implements PluginEvent {
 *		public readonly pluginRequired = {
 *			name: 'lavalyrics-plugin',
 *			version: '^1.1.0'
 *		};
 *
 *		public readonly name = 'LyricsLineEvent';
 *
 *		public readonly T = t<{
 *			lineIndex: number;
 *			line: {
 *				timestamp: number;
 *				duration?: number;
 *				line: string;
 *				plugin: unknown;
 *			};
 *			skipped: boolean;
 *		}>;
 *	}
 *	```
 */
export interface PluginEvent extends TField {
	/**
	 * Name of event
	 */
	readonly name: string;
	/**
	 * Plugin required by event
	 */
	readonly pluginRequired?: PluginRequirement;
}

/**
 * Wrapper object around Lavalink
 */
export class Player extends TypedEventEmitter<PlayerEvents> {
	/**
	 * GuildId of this player
	 */
	public readonly guildId: string;

	/**
	 * Lavalink node this player is connected to
	 */
	public node: Node;

	/**
	 * Base64 encoded data of the current track
	 */
	public track: string | null;

	/**
	 * Global volume of the player
	 */
	public volume: number;

	/**
	 * Pause status in current player
	 */
	public paused: boolean;

	/**
	 * Ping represents the number of milliseconds between heartbeat and ack. Could be `-1` if not connected
	 */
	public ping: number;

	/**
	 * Position in ms of current track
	 */
	public position: number;

	/**
	 * Filters on current track
	 */
	public filters: FilterOptions;

	private pluginEvents: Record<string, ((data: any) => void)[] | undefined> = {};

	public constructor(guildId: string, node: Node) {
		super();
		this.guildId = guildId;
		this.node = node;
		this.track = null;
		this.volume = 100;
		this.paused = false;
		this.position = 0;
		this.ping = 0;
		this.filters = {};
	}

	public get data(): UpdatePlayerInfo {
		const connection = this.node.manager.connections.get(this.guildId)!;
		return {
			guildId: this.guildId,
			playerOptions: {
				track: {
					encoded: this.track,
				},
				position: this.position,
				paused: this.paused,
				filters: this.filters,
				voice: {
					token: connection.serverUpdate!.token,
					endpoint: connection.serverUpdate!.endpoint,
					sessionId: connection.sessionId!,
					channelId: connection.channelId!,
				},
				volume: this.volume,
			},
		};
	}

	/**
	 * Move player to another node
	 *
	 * @param name - Name of node to move to, or the default ideal node
	 * @returns true if the player was moved, false if not
	 */
	public async move(name?: string): Promise<boolean> {
		const connection = this.node.manager.connections.get(this.guildId);
		const node = this.node.manager.nodes.get(name!) ?? this.node.manager.getIdealNode(connection);

		if (!node && ![...this.node.manager.nodes.values()].some((node) => node.state === State.CONNECTED)) {
			throw new Error("No available nodes to move to");
		}

		if (!node || node.name === this.node.name || node.state !== State.CONNECTED) {
			return false;
		}

		let lastNode = this.node.manager.nodes.get(this.node.name);
		if (lastNode?.state !== State.CONNECTED) {
			lastNode = this.node.manager.getIdealNode(connection);
		}

		try {
			await this.destroy();
		} catch (error) {
			this.node.manager.emit(
				"debug",
				this.node.name,
				`[Player] -> [Move] : destroy() on old node failed, continuing move anyway: ${(error as Error).message}`,
			);
		}

		try {
			this.node = node;
			await this.resume();
			return true;
		} catch (error) {
			this.node.manager.emit(
				"debug",
				node.name,
				`[Player] -> [Move] : resume() on new node failed: ${(error as Error).message}`,
			);

			if (!lastNode) {
				return false;
			}

			this.node = lastNode;

			try {
				await this.resume();
			} catch (fallbackError) {
				this.node.manager.emit(
					"debug",
					lastNode.name,
					`[Player] -> [Move] : fallback resume() also failed: ${(fallbackError as Error).message}`,
				);
			}

			return false;
		}
	}

	/**
	 * Destroys the player in remote lavalink side
	 */
	public async destroy(): Promise<void> {
		await this.node.rest.destroyPlayer(this.guildId);
	}

	/**
	 * Play a new track
	 */
	public async playTrack(playerOptions: PlayOptions, noReplace = false): Promise<void> {
		return this.update(playerOptions, noReplace);
	}

	/**
	 * Stop the currently playing track
	 */
	public async stopTrack(): Promise<void> {
		return this.update({ track: { encoded: null }, position: 0 });
	}

	/**
	 * Pause or unpause the currently playing track
	 *
	 * @param paused - Boolean value to specify whether to pause or unpause the current bot user
	 */
	public async setPaused(paused = true): Promise<void> {
		return this.update({ paused });
	}

	/**
	 * Seek to a specific time in the currently playing track
	 *
	 * @param position - Position to seek to in milliseconds
	 */
	public async seekTo(position: number): Promise<void> {
		return this.update({ position });
	}

	/**
	 * Sets the global volume of the player
	 *
	 * @param volume - Target volume 0-1000
	 */
	public async setGlobalVolume(volume: number): Promise<void> {
		return this.update({ volume });
	}

	/**
	 * Sets the filter volume of the player
	 *
	 * @param volume - Target volume 0.0-5.0
	 */
	public async setFilterVolume(volume: number): Promise<void> {
		return this.setFilters({ volume });
	}

	/**
	 * Change the equalizer settings applied to the currently playing track
	 *
	 * @param equalizer - An array of objects that conforms to the Bands type that define volumes at different frequencies
	 */
	public async setEqualizer(equalizer: Band[]): Promise<void> {
		return this.setFilters({ equalizer });
	}

	/**
	 * Change the karaoke settings applied to the currently playing track
	 *
	 * @param karaoke - An object that conforms to the KaraokeSettings type that defines a range of frequencies to mute
	 */
	public async setKaraoke(karaoke?: KaraokeSettings): Promise<void> {
		return this.setFilters({ karaoke: karaoke ?? null });
	}

	/**
	 * Change the timescale settings applied to the currently playing track
	 *
	 * @param timescale - An object that conforms to the TimescaleSettings type that defines the time signature to play the audio at
	 */
	public async setTimescale(timescale?: TimescaleSettings): Promise<void> {
		return this.setFilters({ timescale: timescale ?? null });
	}

	/**
	 * Change the tremolo settings applied to the currently playing track
	 *
	 * @param tremolo - An object that conforms to the FreqSettings type that defines an oscillation in volume
	 */
	public async setTremolo(tremolo?: FreqSettings): Promise<void> {
		return this.setFilters({ tremolo: tremolo ?? null });
	}

	/**
	 * Change the vibrato settings applied to the currently playing track
	 *
	 * @param vibrato - An object that conforms to the FreqSettings type that defines an oscillation in pitch
	 */
	public async setVibrato(vibrato?: FreqSettings): Promise<void> {
		return this.setFilters({ vibrato: vibrato ?? null });
	}

	/**
	 * Change the rotation settings applied to the currently playing track
	 *
	 * @param rotation - An object that conforms to the RotationSettings type that defines the frequency of audio rotating round the listener
	 */
	public async setRotation(rotation?: RotationSettings): Promise<void> {
		return this.setFilters({ rotation: rotation ?? null });
	}

	/**
	 * Change the distortion settings applied to the currently playing track
	 *
	 * @param distortion - An object that conforms to DistortionSettings that defines distortions in the audio
	 * @returns The current player instance
	 */
	public async setDistortion(distortion?: DistortionSettings): Promise<void> {
		return this.setFilters({ distortion: distortion ?? null });
	}

	/**
	 * Change the channel mix settings applied to the currently playing track
	 *
	 * @param channelMix - An object that conforms to ChannelMixSettings that defines how much the left and right channels affect each other (setting all factors to 0.5 causes both channels to get the same audio)
	 */
	public async setChannelMix(channelMix?: ChannelMixSettings): Promise<void> {
		return this.setFilters({ channelMix: channelMix ?? null });
	}

	/**
	 * Change the low pass settings applied to the currently playing track
	 *
	 * @param lowPass - An object that conforms to LowPassSettings that defines the amount of suppression on higher frequencies
	 */
	public async setLowPass(lowPass?: LowPassSettings): Promise<void> {
		return this.setFilters({ lowPass: lowPass ?? null });
	}

	/**
	 * Get the value of a plugin defined filter
	 *
	 * @param filter - Plugin filter config (see {@link PluginFilter})
	 * @returns Filter object as specified by the `TData` function
	 */
	public getPluginFilter<TFilter extends PluginFilter, TData = TReturnType<TFilter>>(
		filter: TFilter,
	): TData | undefined {
		// TODO: should we check for plugins here? we shouldn't need to since it returns undefined
		return this.filters.pluginFilters?.[filter.name] as TData;
	}

	/**
	 * Set a plugin defined filter
	 *
	 * @param filter - Plugin filter config (see {@link PluginFilter})
	 * @param data - Filter object as specified by the `TData` function
	 * @throws {@link PluginError} when plugin required by the filter is not satisfied by plugins on this node
	 */
	public async setPluginFilter<TFilter extends PluginFilter, TData = TReturnType<TFilter>>(
		filter: TFilter,
		data?: TData,
	): Promise<void> {
		// TODO: should we check for plugins (name, version) or the filters list instead?
		// TODO: should we cache the plugin check somehow?
		if (filter.pluginRequired) {
			validatePluginRequirement(
				`filter ${filter.name}`,
				filter.pluginRequired,
				await this.node.rest.client._getNodePlugins(),
			);
		}

		return this.setFilters({ pluginFilters: { [filter.name]: data ?? null } });
	}

	/**
	 * Change the all filter settings applied to the currently playing track
	 *
	 * @param filters - An object that conforms to FilterOptions that defines all filters to apply/modify
	 */
	public async setFilters(filters: FilterOptions): Promise<void> {
		return this.update({ filters });
	}

	/**
	 * Clear all filters applied to the currently playing track
	 */
	public async clearFilters(): Promise<void> {
		return this.setFilters({
			volume: 1,
			equalizer: [],
			karaoke: null,
			timescale: null,
			tremolo: null,
			vibrato: null,
			rotation: null,
			distortion: null,
			channelMix: null,
			lowPass: null,
			pluginFilters: null,
		});
	}

	/**
	 * Resumes the current track
	 *
	 * @param options - An object that conforms to ResumeOptions that specify behavior on resuming
	 * @param noReplace - Set it to true if you don't want to replace the currently playing track
	 */
	public async resume(options: ResumeOptions = {}, noReplace = false): Promise<void> {
		const data = this.data;

		const patch: Partial<typeof data.playerOptions> = {};

		if (typeof options.position === "number") {
			patch.position = options.position;
		}

		if (typeof options.endTime === "number") {
			patch.endTime = options.endTime;
		}

		if (typeof options.paused === "boolean") {
			patch.paused = options.paused;
		}

		if (typeof options.volume === "number") {
			patch.volume = options.volume;
		}

		data.playerOptions = {
			...data.playerOptions,
			...patch,
		};

		await this.update(data.playerOptions, noReplace);

		this.emit("resumed", this);
	}

	/**
	 * If you want to update the whole player yourself, sends raw update player info to lavalink
	 *
	 * @param playerOptions - Options to update the player data
	 * @param noReplace - Set it to true if you don't want to replace the currently playing track
	 */
	public async update(playerOptions: UpdatePlayerOptions, noReplace = false): Promise<void> {
		await this.node.rest.updatePlayer({
			guildId: this.guildId,
			noReplace,
			playerOptions,
		});

		const { filters, track, paused, volume, position } = playerOptions;

		if (!noReplace) {
			this.paused = false;
		}

		if (filters) {
			this.filters = {
				...this.filters,
				...filters,
			};
		}

		if (track !== undefined) {
			this.track = track.encoded ?? null;
		}

		if (typeof paused === "boolean") {
			this.paused = paused;
		}

		if (typeof volume === "number") {
			this.volume = volume;
		}

		if (typeof position === "number") {
			this.position = position;
		}
	}

	/**
	 * Cleans this player instance
	 *
	 * @internal
	 */
	public clean(): void {
		this.removeAllListeners();
		this.track = null;
		this.volume = 100;
		this.position = 0;
		this.filters = {};
		this.pluginEvents = {};
	}

	/**
	 * Sends server update to lavalink
	 *
	 * @internal
	 */
	public async sendServerUpdate(connection: Connection): Promise<void> {
		const playerUpdate = {
			guildId: this.guildId,
			playerOptions: {
				voice: {
					token: connection.serverUpdate!.token,
					endpoint: connection.serverUpdate!.endpoint,
					sessionId: connection.sessionId!,
					channelId: connection.channelId!,
				},
			},
		};
		await this.node.rest.updatePlayer(playerUpdate);
	}

	/**
	 * Handle player update data
	 */
	public onPlayerUpdate(json: PlayerUpdate): void {
		const { position, ping } = json.state;
		this.position = position;
		this.ping = ping;
		this.emit("update", json);
	}

	/**
	 * Handle player events received from Lavalink
	 *
	 * @param json - JSON data from Lavalink
	 * @internal
	 */
	public onPlayerEvent(
		json: TrackEndEvent | TrackExceptionEvent | TrackStartEvent | TrackStuckEvent | WebSocketClosedEvent,
	): void {
		switch (json.type) {
			case PlayerEventType.TRACK_START_EVENT:
				if (this.track) {
					this.track = json.track.encoded;
				}

				this.emit("start", json);
				break;
			case PlayerEventType.TRACK_END_EVENT:
				this.emit("end", json);
				break;
			case PlayerEventType.TRACK_STUCK_EVENT:
				this.emit("stuck", json);
				break;
			case PlayerEventType.TRACK_EXCEPTION_EVENT:
				this.emit("exception", json);
				break;
			case PlayerEventType.WEBSOCKET_CLOSED_EVENT:
				this.emit("closed", json);
				break;
			default: {
				// TODO: fix types for json
				const { type } = json as { type: string };
				if (type in this.pluginEvents) {
					// these run sequentially in unknown order (bad?)
					// TODO: should we check if this.pluginEvents[type] is interable? will throw TypeError
					for (const callback of this.pluginEvents[type]!) {
						try {
							// eslint-disable-next-line n/callback-return, promise/prefer-await-to-callbacks
							callback(json);
						} catch {
							// TODO: should we rethrow error here?
						}
					}
				} else {
					this.node.manager.emit(
						"debug",
						this.node.name,
						`[Player] -> [Node] : Unknown Player Event Type, Data => ${JSON.stringify(json)}`,
					);
				}
			}
		}
	}

	public onPluginEvent<
		TEvent extends PluginEvent,
		TData = PlayerEvent & TReturnType<TEvent> & { type: TEvent["name"] },
	>(plugin: PluginEvent, callback: (data: TData) => void) {
		// TODO: insert plugin check here maybe? but its async
		// plugin event callback is never called if LL does not
		// send event so may cause confusion

		this.pluginEvents[plugin.name] ??= [];
		this.pluginEvents[plugin.name]?.push(callback);
	}
}
