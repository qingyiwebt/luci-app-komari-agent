'use strict';
'require view';
'require form';
'require poll';
'require rpc';
'require ui';

const status = rpc.declare({
	object: 'luci.komari-agent',
	method: 'status',
	reject: true
});

const actions = {
	download: _('Download binary'),
	remove: _('Remove binary'),
	start: _('Start'),
	stop: _('Stop'),
	restart: _('Restart')
};

const serviceErrors = {
	2: _('Download the Agent binary first.'),
	3: _('Enable the Agent, enter the endpoint and token, and click Save & Apply.')
};

const downloadErrors = {
	2: _('This OpenWrt architecture has no supported upstream binary.'),
	3: _('A binary operation is already running.')
};

return view.extend({
	render() {
		const map = new form.Map('komari-agent', _('Komari Agent'));
		const section = map.section(form.NamedSection, 'main', 'agent', _('Connection'));
		const enabled = section.option(form.Flag, 'enabled', _('Enable Agent'),
			_('Start at boot and apply connection changes to the service.'));
		enabled.default = enabled.disabled;
		enabled.rmempty = false;

		const endpoint = section.option(form.Value, 'endpoint', _('Endpoint'));
		endpoint.placeholder = 'https://komari.example.com';
		endpoint.depends('enabled', '1');
		endpoint.retain = true;
		endpoint.rmempty = false;
		endpoint.validate = function(sectionId, value) {
			try {
				const url = new URL(value);
				if (/^https?:\/\/[^/]/.test(value) && !/[\s\\?#]/.test(value) &&
				    url.hostname && !/^[^:]+:\/\/[^/]*@/.test(value))
					return true;
			}
			catch (error) {
				// Invalid URL syntax.
			}
			return _('Enter an HTTP or HTTPS URL without credentials, a query or a fragment.');
		};

		const token = section.option(form.Value, 'token', _('Token'));
		token.password = true;
		token.depends('enabled', '1');
		token.retain = true;
		token.rmempty = false;
		token.validate = function(sectionId, value) {
			return value && !/[\s\x00-\x1f\x7f]/.test(value) || _('Enter a token without spaces.');
		};

		const processStatus = E('span', { 'role': 'status' }, _('Checking status…'));
		const binaryStatus = E('span', { 'role': 'status' }, _('Checking status…'));
		const buttons = {};
		let busy = false;
		let currentStatus = null;

		function renderStatus() {
			const binary = currentStatus?.binary;
			const messages = [];
			processStatus.textContent = !currentStatus ? _('Status unavailable') :
				currentStatus.running ? _('Running') : _('Stopped');

			if (!binary)
				messages.push(_('Status unavailable'));
			else {
				messages.push(binary.version ? _('Installed version: %s').format(binary.version) :
					binary.installed ? _('Installed') : _('Not installed'));
				if (!binary.supported)
					messages.push(downloadErrors[2]);
				else if (binary.download === 'running')
					messages.push(_('Checking the release and verifying the binary…'));
				else if (binary.download === 'failed')
					messages.push(_('Download or update failed. Retry or check the system log.'));
				else if (binary.download === 'current')
					messages.push(_('Already up to date'));
				else if (binary.download === 'restart_failed')
					messages.push(_('Binary updated. Restart the service to use it.'));
			}
			binaryStatus.textContent = messages.join(' · ');

			if (buttons.download) {
				buttons.download.disabled = busy || !binary?.supported || binary.download === 'running';
				buttons.download.textContent = binary?.installed ? _('Check and update') : actions.download;
				buttons.remove.disabled = busy || !binary?.installed || binary.download === 'running';
				buttons.start.disabled = busy || !binary?.installed || currentStatus.running;
				buttons.stop.disabled = busy || !binary?.installed;
				buttons.restart.disabled = busy || !binary?.installed || !currentStatus.running;
			}
		}

		async function refreshStatus() {
			currentStatus = await status().catch(() => null);
			renderStatus();
		}

		const binaryControls = [];
		const serviceControls = [];
		if (L.hasViewPermission()) {
			for (const [method, label] of Object.entries(actions)) {
				const call = rpc.declare({ object: 'luci.komari-agent', method, reject: true });
				const isBinaryAction = method === 'download' || method === 'remove';
				buttons[method] = E('button', {
					'type': 'button',
					'class': method === 'remove' ? 'cbi-button cbi-button-remove' : 'cbi-button cbi-button-action',
					'disabled': true,
					'click': async () => {
						if (method === 'remove' && !window.confirm(_('Stop the Agent and remove its binary?')))
							return;
						busy = true;
						renderStatus();
						try {
							const result = await call();
							const errors = isBinaryAction ? downloadErrors : serviceErrors;
							if (result?.code !== 0)
								throw new Error(errors[result?.code] || _('The action failed. Check the system log.'));
						}
						catch (error) {
							ui.addNotification(null, E('p', {}, error.message), 'error');
						}
						finally {
							busy = false;
							await refreshStatus();
						}
					}
				}, label);
				(isBinaryAction ? binaryControls : serviceControls).push(buttons[method], ' ');
			}
		}

		poll.add(refreshStatus, 3);
		void refreshStatus();

		return map.render().then((node) => E([], [
			node,
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, _('Agent binary')),
				E('p', {}, binaryStatus),
				E('p', {}, binaryControls)
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, _('Service')),
				E('p', {}, [ _('Local process'), ' · ', processStatus ]),
				E('p', {}, serviceControls)
			])
		]));
	}
});
