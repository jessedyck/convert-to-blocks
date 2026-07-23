const { wp, location } = window;

/**
 * MigrationClient provides the client-side support for the BE MigrationAgent.
 */
class MigrationClient {
	/**
	 * Initializes the client with the specified config settings.
	 *
	 * @param {object} config The convert to blocks config
	 */
	constructor(config) {
		this.config = config;
		this.saved = false;
		this.didNext = false;
	}

	/**
	 * Saves the curent post by manually dispatching savePost.
	 */
	save() {
		// don't rerun after save
		if (this.saved) {
			return;
		}

		this.saved = true;

		const { dispatch, select } = wp.data;
		const editor = dispatch('core/editor');

		// savePost() resolves only after the REST save request completes, so
		// awaiting it guarantees the converted content is persisted before we
		// navigate to the next post. Advancing from a subscribe() callback (as
		// this previously did) fired the moment saving *started*, so on large
		// or slow sites the client navigated away mid-save and posts were
		// silently skipped. See https://github.com/10up/convert-to-blocks/issues/217
		editor.savePost().then(() => {
			if (select('core/editor').didPostSaveRequestFail()) {
				// Halt the batch on this post and surface why, rather than
				// silently skipping it, so the operator can fix the error and
				// re-run the migration.
				dispatch('core/notices').createErrorNotice(
					wp.i18n.__(
						'Convert to Blocks could not save this post, so the batch migration stopped here. Resolve the error and re-run the migration.',
						'convert-to-blocks'
					),
					{ id: 'convert-to-blocks-save-failed', isDismissible: true }
				);
				return;
			}

			if (this.hasNext()) {
				this.next();
			}
		});
	}

	/**
	 * Checks if there is a post in the queue.
	 *
	 * @returns {boolean} True or false if next is present.
	 */
	hasNext() {
		if (this.didNext) {
			return false;
		}

		if (!this.hasNextConfig()) {
			return false;
		}

		return this.config.agent.next;
	}

	/**
	 * Navigates to the next post to migrate.
	 */
	next() {
		if (!this.hasNextConfig()) {
			return;
		}

		this.didNext = true;
		location.href = this.config.agent.next;
	}

	/**
	 * Checks if the next migration post data is present in config.
	 *
	 * @returns {boolean} True or false if next config is present
	 */
	hasNextConfig() {
		if (!this.config) {
			return false;
		}

		if (!this.config.agent) {
			return false;
		}

		if (!this.config.agent.next) {
			return false;
		}

		return true;
	}
}

export default MigrationClient;
