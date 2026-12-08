package com.soubhagya.policyimpactengine.monitoring.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import java.nio.charset.StandardCharsets;
import java.time.Clock;

import org.junit.jupiter.api.Test;
import org.springframework.boot.convert.ApplicationConversionService;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.ConversionService;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;
import org.springframework.transaction.PlatformTransactionManager;

import com.soubhagya.policyimpactengine.monitoring.MonitoringConfiguration;
import com.soubhagya.policyimpactengine.notification.application.FanOutTaskService;
import com.soubhagya.policyimpactengine.policy.application.PolicyCheckService;
import com.soubhagya.policyimpactengine.policy.application.PolicyObservationService;
import com.soubhagya.policyimpactengine.policy.domain.PolicyRepository;

class PolicyObservationSchedulerConditionalTest {

	private static ApplicationContextRunner coreRunner() {
		return new ApplicationContextRunner()
				.withUserConfiguration(ConversionServiceConfiguration.class)
				.withBean(PolicyRepository.class, () -> mock(PolicyRepository.class))
				.withBean(PolicyObservationService.class,
						() -> mock(PolicyObservationService.class))
				.withBean(FanOutTaskService.class, () -> mock(FanOutTaskService.class))
				.withBean(PlatformTransactionManager.class,
						() -> mock(PlatformTransactionManager.class));
	}

	private static ApplicationContextRunner schedulerRunner() {
		return coreRunner()
				.withBean(Clock.class, Clock::systemUTC)
				.withUserConfiguration(PolicyObservationScheduler.class);
	}

	@Test
	void schedulerIsEnabledWhenPropertyIsAbsent() {
		schedulerRunner().run(context -> assertThat(context)
				.hasSingleBean(PolicyObservationScheduler.class));
	}

	@Test
	void schedulerIsEnabledWhenPropertyIsTrue() {
		schedulerRunner()
				.withPropertyValues("monitoring.scheduler.enabled=true")
				.run(context -> assertThat(context)
						.hasSingleBean(PolicyObservationScheduler.class));
	}

	@Test
	void schedulerIsAbsentWhenPropertyIsFalse() {
		schedulerRunner()
				.withPropertyValues("monitoring.scheduler.enabled=false")
				.run(context -> assertThat(context)
						.doesNotHaveBean(PolicyObservationScheduler.class));
	}

	@Test
	void disablingObservationSchedulerKeepsOtherScheduledComponentsActive() {
		coreRunner()
				.withUserConfiguration(MonitoringConfiguration.class,
						PolicyObservationScheduler.class, MarkerScheduledComponent.class)
				.withPropertyValues("monitoring.scheduler.enabled=false")
				.run(context -> {
					assertThat(context).doesNotHaveBean(PolicyObservationScheduler.class);
					assertThat(context).hasSingleBean(MarkerScheduledComponent.class);
					assertThat(context)
							.hasSingleBean(ScheduledAnnotationBeanPostProcessor.class);
				});
	}

	@Test
	void manualCheckServiceRemainsAvailableWhenSchedulerDisabled() {
		schedulerRunner()
				.withUserConfiguration(PolicyCheckService.class)
				.withPropertyValues("monitoring.scheduler.enabled=false")
				.run(context -> {
					assertThat(context).doesNotHaveBean(PolicyObservationScheduler.class);
					assertThat(context).hasSingleBean(PolicyCheckService.class);
				});
	}

	@Test
	void exampleConfigurationKeepsProductionDefaultEnabled() throws Exception {
		ClassPathResource resource = new ClassPathResource("application-example.properties");

		String content = new String(resource.getInputStream().readAllBytes(),
				StandardCharsets.UTF_8);

		assertThat(content).contains("monitoring.scheduler.enabled=true");
	}

	@Configuration
	static class ConversionServiceConfiguration {

		@Bean
		ConversionService conversionService() {
			return ApplicationConversionService.getSharedInstance();
		}
	}

	static class MarkerScheduledComponent {

		@Scheduled(fixedDelayString = "PT24H")
		void noop() {
		}
	}
}
